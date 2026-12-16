import {
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { NotificationsService } from '../notifications/notifications.service';
import { OrderReconciliationService } from '../orders/order-reconciliation.service';
import { PaymentMatchingService } from './payment-matching.service';
import { WebhookLog, WebhookLogDocument } from './schemas/webhook-log.schema';
import {
  findSepayOrderCode,
  getSepaySignatureFailure,
  parseSepayTransactionTime,
  SepayPayload,
} from './sepay-payload';

/**
 * Xử lý webhook giao dịch SePay: kiểm chữ ký, chống xử lý trùng qua `webhook_logs`,
 * rồi khớp với đơn hàng qua `PaymentMatchingService` (đủ / thiếu / thừa / trễ / chưa khớp).
 */
@Injectable()
export class SepayWebhookService {
  private readonly logger = new Logger(SepayWebhookService.name);

  constructor(
    @InjectModel(WebhookLog.name)
    private readonly webhookLogs: Model<WebhookLogDocument>,
    private readonly orders: OrderReconciliationService,
    private readonly matching: PaymentMatchingService,
    private readonly notifications: NotificationsService,
    private readonly config: ConfigService,
  ) {}

  private get webhookSecret() {
    return (
      this.config.get<string>('SEPAY_WEBHOOK_SECRET') ||
      this.config.get<string>('SEPAY_WEBHOOK_KEY')
    );
  }

  private get bankAccount() {
    return this.config.get<string>('BANK_ACCOUNT') || '00002346971';
  }

  async handle(
    signature: string | undefined,
    timestamp: string | undefined,
    rawBody: Buffer | undefined,
    payload: SepayPayload,
  ) {
    const hmacFailure = getSepaySignatureFailure(
      this.webhookSecret,
      signature,
      timestamp,
      rawBody,
    );
    if (hmacFailure) {
      this.logger.warn(`Rejected SePay webhook: ${hmacFailure}`);
      throw new UnauthorizedException('Invalid SePay webhook signature.');
    }

    this.logger.log(
      `Received SePay webhook transaction ${String(payload?.id ?? 'unknown')}.`,
    );
    if (
      (typeof payload?.id !== 'number' && typeof payload?.id !== 'string') ||
      !Number.isFinite(Number(payload.id)) ||
      typeof payload.transferType !== 'string' ||
      typeof payload.transferAmount !== 'number' ||
      !Number.isFinite(payload.transferAmount)
    ) {
      throw new ConflictException('Invalid SePay webhook payload.');
    }

    const transactionId = String(payload.id);
    let log: WebhookLogDocument;
    try {
      log = await this.webhookLogs.create({
        transactionId,
        status: 'processing',
        code: payload.code ?? undefined,
        transferType: payload.transferType,
        payload,
      });
    } catch (error) {
      if (isDuplicateKey(error)) {
        const previous = await this.webhookLogs
          .findOne({ transactionId })
          .lean();
        if (!previous) return { success: true };
        if (
          ['processed', 'ignored', 'manual_review'].includes(previous.status)
        ) {
          return { success: true };
        }
        const staleProcessing =
          previous.status === 'processing' &&
          previous.updatedAt &&
          previous.updatedAt < new Date(Date.now() - 120_000);
        if (previous.status !== 'failed' && !staleProcessing)
          return { success: true };
        const claimed = await this.webhookLogs
          .findOneAndUpdate(
            { _id: previous._id, status: previous.status },
            {
              $set: {
                status: 'processing',
                payload,
                transferType: payload.transferType,
              },
              $unset: { error: 1 },
            },
            { new: true },
          )
          .exec();
        if (!claimed) return { success: true };
        log = claimed;
      } else {
        throw error;
      }
    }

    try {
      const finish = async (
        status: string,
        fields: Partial<WebhookLog> = {},
      ) => {
        log.status = status;
        Object.assign(log, fields);
        await log.save();
      };

      const transactionAt = parseSepayTransactionTime(payload.transactionDate);
      log.amount = payload.transferAmount;
      log.content =
        typeof payload.content === 'string'
          ? payload.content.slice(0, 500)
          : undefined;
      log.transactionAt = transactionAt ?? new Date();

      if (payload.transferType !== 'in') {
        await finish('ignored');
        return { success: true };
      }
      if (payload.accountNumber !== this.bankAccount) {
        await finish('ignored', {
          error: 'Destination account did not match configuration.',
        });
        return { success: true };
      }

      // Không tìm thấy mã đơn → "chưa khớp", chờ admin gán tay (UC32 4a).
      const code = findSepayOrderCode(payload, this.orders.orderPrefix);
      const order = code ? await this.orders.findByCode(code) : null;
      if (!order) {
        await finish('manual_review', {
          code,
          matchStatus: 'unmatched',
          note: code ? 'Không tìm thấy đơn hàng' : 'Nội dung không chứa mã đơn',
        });
        await this.notifications
          .notifyStaff({
            type: 'payment',
            title: 'Giao dịch chưa khớp đơn',
            body: `${payload.transferAmount.toLocaleString('vi-VN')}đ — ${String(payload.content ?? '')}`,
            link: '/admin/transactions',
          })
          .catch(() => undefined);
        return { success: true };
      }

      const result = await this.matching.match(order, {
        transactionId,
        amount: payload.transferAmount,
        referenceCode: payload.referenceCode,
        at: log.transactionAt,
      });
      await finish(
        result.matchStatus === 'matched' ? 'processed' : 'manual_review',
        {
          code: order.code,
          matchStatus: result.matchStatus,
          note: result.note,
        },
      );
      return { success: true };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unknown processing error.';
      this.logger.error(
        `Failed to process SePay transaction ${transactionId}: ${message}`,
      );
      try {
        log.status = 'failed';
        log.error = message;
        await log.save();
      } catch {
        this.logger.error(
          `Could not update webhook log for transaction ${transactionId}.`,
        );
      }
      throw error;
    }
  }
}
