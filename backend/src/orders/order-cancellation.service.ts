import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CouponsService } from '../coupons/coupons.service';
import { InventoryService } from '../inventory/inventory.service';
import type { RefundBankAccountDto } from '../refunds/dto/refund.dto';
import { RefundsService } from '../refunds/refunds.service';
import { OrderNotifierService } from './order-notifier.service';
import { type OrderStatus } from './order-status';
import { Order, OrderDocument } from './schemas/order.schema';

export type CancelOrderInput = {
  by: 'customer' | 'admin' | 'system';
  actorName?: string;
  reason: string;
  allowedFrom: OrderStatus[];
  refundAccount?: RefundBankAccountDto;
  /** Hết hạn thanh toán: đánh dấu paymentStatus = expired. */
  expirePayment?: boolean;
};

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

/**
 * Huỷ đơn dùng chung cho khách (UC16), admin (UC27) và job hết hạn thanh toán:
 * đổi trạng thái nguyên tử → hoàn tồn kho → trả lượt mã giảm giá → tạo yêu cầu hoàn tiền nếu đã nhận tiền.
 */
@Injectable()
export class OrderCancellationService {
  private readonly logger = new Logger(OrderCancellationService.name);

  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly inventory: InventoryService,
    private readonly coupons: CouponsService,
    private readonly refunds: RefundsService,
    private readonly notifier: OrderNotifierService,
  ) {}

  async cancel(
    filter: { _id: Types.ObjectId | string; userId?: Types.ObjectId },
    input: CancelOrderInput,
  ) {
    const now = new Date();
    const updated = await this.orders
      .findOneAndUpdate(
        { ...filter, status: { $in: input.allowedFrom } },
        {
          $set: {
            status: 'cancelled',
            cancelledAt: now,
            cancelReason: input.reason,
            cancelledBy: input.by,
            ...(input.expirePayment ? { paymentStatus: 'expired' } : {}),
          },
          $unset: { expiresAt: 1 },
          $push: {
            statusHistory: {
              status: 'cancelled',
              at: now,
              by: input.actorName ?? input.by,
              note: input.reason,
            },
          },
        },
        { new: true },
      )
      .exec();
    if (!updated)
      throw new ConflictException(
        'Đơn hàng đã thay đổi trạng thái, không thể huỷ.',
      );

    await this.releaseResources(updated, input.reason);

    const received =
      updated.paymentStatus === 'paid'
        ? updated.receivedAmount || updated.totalPrice
        : (updated.receivedAmount ?? 0);
    if (updated.paymentMethod === 'bank' && received > 0) {
      await this.refunds.createRequest({
        orderId: updated._id,
        orderCode: updated.code,
        userId: updated.userId,
        amount: received,
        reason: `Huỷ đơn: ${input.reason}`,
        source: input.by === 'customer' ? 'cancel' : 'admin_cancel',
        bankAccount: input.refundAccount,
      });
    }

    const title =
      input.by === 'system'
        ? 'Đơn hàng đã tự động huỷ'
        : 'Đơn hàng đã được huỷ';
    const refundNote =
      received > 0
        ? ` Số tiền ${money(received)} sẽ được hoàn trong 3–5 ngày làm việc.`
        : '';
    await this.notifier
      .notify(
        updated,
        title,
        `Đơn ${updated.code} đã huỷ. Lý do: ${input.reason}.${refundNote}`,
        { email: true },
      )
      .catch(() => undefined);
    if (input.by === 'customer') {
      await this.notifier
        .notifyStaff(
          'Khách huỷ đơn',
          `${updated.code}: ${input.reason}`,
          updated._id.toString(),
        )
        .catch(() => undefined);
    }
    return updated.toObject();
  }

  /** Hoàn kho + trả mã giảm giá; lỗi thì ghi log để admin xử lý tay, không chặn việc huỷ. */
  private async releaseResources(order: OrderDocument, reason: string) {
    if (order.stockReserved !== false) await this.restock(order, reason);
    await this.coupons.release(order._id).catch(() => undefined);
  }

  private async restock(order: OrderDocument, reason: string) {
    try {
      await this.inventory.releaseForOrder(
        order.items.map((item) => ({
          productId: item.productId.toString(),
          sku: item.sku,
          quantity: item.quantity,
          name: item.name,
        })),
        order.code ?? order._id.toString(),
        'order_cancel',
        `Huỷ đơn: ${reason}`,
      );
    } catch (error) {
      this.logger.error(
        `Could not restock cancelled order ${order.code}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
