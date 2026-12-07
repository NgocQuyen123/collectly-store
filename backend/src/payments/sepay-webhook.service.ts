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
import { OrderReconciliationService } from '../orders/order-reconciliation.service';
import { WebhookLog, WebhookLogDocument } from './schemas/webhook-log.schema';
import {
  findSepayOrderCode,
  getSepaySignatureFailure,
  parseSepayTransactionTime,
  SepayPayload,
} from './sepay-payload';

/**
 * Xử lý webhook giao dịch SePay: kiểm chữ ký, chống xử lý trùng qua `webhook_logs`,
 * rồi đối soát với đơn hàng (đã thanh toán / cần duyệt tay / bỏ qua).
 */
@Injectable()
export class SepayWebhookService {
  private readonly logger = new Logger(SepayWebhookService.name);

  constructor(
    @InjectModel(WebhookLog.name)
    private readonly webhookLogs: Model<WebhookLogDocument>,
    private readonly orders: OrderReconciliationService,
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
      const finish = async (status: string, code?: string, error?: string) => {
        log.status = status;
        if (code !== undefined) log.code = code;
        if (error !== undefined) log.error = error;
        await log.save();
      };

      if (payload.transferType !== 'in') {
        await finish('ignored');
        return { success: true };
      }
      if (payload.accountNumber !== this.bankAccount) {
        await finish(
          'ignored',
          undefined,
          'Destination account did not match configuration.',
        );
        return { success: true };
      }

      const code = findSepayOrderCode(payload, this.orders.orderPrefix);
      if (!code) {
        await finish('ignored');
        return { success: true };
      }
      log.code = code;

      const order = await this.orders.findByCode(code);
      if (!order) {
        await finish('ignored', code, 'No matching order.');
        return { success: true };
      }

      const now = new Date();
      const transactionAt = parseSepayTransactionTime(payload.transactionDate);
      const paidBeforeDeadline = Boolean(
        order.expiresAt &&
        (transactionAt
          ? transactionAt <= order.expiresAt
          : order.expiresAt > now),
      );
      const expired = !paidBeforeDeadline;
      const retryWasAlreadyExpired =
        order.paymentStatus === 'expired' &&
        Boolean(transactionAt && paidBeforeDeadline);
      if (order.paymentStatus === 'paid') {
        await finish('ignored', code, 'Order was already paid.');
        return { success: true };
      }
      if (
        order.status !== 'pending' ||
        (order.paymentStatus !== 'pending' && !retryWasAlreadyExpired) ||
        expired ||
        payload.transferAmount < order.totalPrice
      ) {
        const reason =
          order.paymentStatus === 'expired' || expired
            ? 'Payment arrived after the order expired.'
            : order.status !== 'pending'
              ? `Order fulfillment status is ${order.status}.`
              : order.paymentStatus !== 'pending'
                ? `Order payment status is ${String(order.paymentStatus)}.`
                : 'Transfer amount is less than the order total.';
        if (
          order.paymentStatus === 'pending' ||
          order.paymentStatus === 'expired'
        ) {
          await this.orders.flagForManualReview(order._id, {
            expired,
            reason,
            transactionId,
            referenceCode: payload.referenceCode,
            receivedAmount: payload.transferAmount,
          });
          await finish('manual_review', code, reason);
        } else {
          await finish('ignored', code, reason);
        }
        this.logger.warn(
          `SePay transaction ${transactionId} requires review: ${reason}`,
        );
        return { success: true };
      }

      const paid = await this.orders.markPaid({
        orderId: order._id,
        fromPaymentStatus: retryWasAlreadyExpired ? 'expired' : 'pending',
        transactionAt,
        now,
        receivedAmount: payload.transferAmount,
        transactionId,
        referenceCode: payload.referenceCode,
      });

      if (!paid) {
        const currentStatus = await this.orders.findPaymentStatusById(
          order._id,
        );
        const reason =
          currentStatus === 'paid'
            ? 'Order was paid by another transaction.'
            : 'Order changed while this transaction was being processed.';
        await finish('ignored', code, reason);
        return { success: true };
      }

      await finish('processed', code);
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
