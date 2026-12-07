import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OrderCodeService } from './order-code.service';
import { Order, OrderDocument } from './schemas/order.schema';

export type ManualReviewInput = {
  expired: boolean;
  reason: string;
  transactionId: string;
  referenceCode?: string;
  receivedAmount: number;
};

export type MarkPaidInput = {
  orderId: Types.ObjectId;
  fromPaymentStatus: 'pending' | 'expired';
  transactionAt?: Date;
  now: Date;
  receivedAmount: number;
  transactionId: string;
  referenceCode?: string;
};

/**
 * Đối soát thanh toán: các thao tác đổi trạng thái thanh toán của đơn.
 * Mọi chuyển trạng thái đều là update có điều kiện (nguyên tử) để chịu được webhook/job chạy song song.
 */
@Injectable()
export class OrderReconciliationService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly orderCodes: OrderCodeService,
  ) {}

  /** Tiền tố mã đơn, để module thanh toán tìm mã trong nội dung chuyển khoản. */
  get orderPrefix() {
    return this.orderCodes.prefix;
  }

  findByCode(code: string) {
    return this.orders.findOne({ code }).exec();
  }

  async findPaymentStatusById(orderId: Types.ObjectId) {
    const order = await this.orders
      .findById(orderId, { paymentStatus: 1 })
      .lean();
    return order?.paymentStatus;
  }

  /** Đánh dấu đơn cần admin đối soát thủ công (chuyển thiếu, quá hạn…). */
  async flagForManualReview(orderId: Types.ObjectId, input: ManualReviewInput) {
    await this.orders.updateOne(
      { _id: orderId, paymentStatus: { $in: ['pending', 'expired'] } },
      {
        $set: {
          ...(input.expired ? { paymentStatus: 'expired' } : {}),
          manualReview: true,
          manualReviewReason: input.reason,
          sepayTransactionId: input.transactionId,
          referenceCode: input.referenceCode,
          receivedAmount: input.receivedAmount,
        },
      },
    );
  }

  /**
   * Chuyển đơn sang "đã thanh toán".
   * Trả `null` nếu đơn đã đổi trạng thái, hết hạn hoặc tiền nhận chưa đủ.
   */
  markPaid(input: MarkPaidInput) {
    const { transactionAt, now } = input;
    return this.orders
      .findOneAndUpdate(
        {
          _id: input.orderId,
          status: 'pending',
          paymentStatus: input.fromPaymentStatus,
          expiresAt: transactionAt ? { $gte: transactionAt } : { $gt: now },
          totalPrice: { $lte: input.receivedAmount },
        },
        {
          $set: {
            paymentStatus: 'paid',
            paidAt: transactionAt ?? now,
            sepayTransactionId: input.transactionId,
            referenceCode: input.referenceCode,
            receivedAmount: input.receivedAmount,
            manualReview: false,
          },
          $unset: { manualReviewReason: 1 },
        },
        { new: true },
      )
      .exec();
  }

  /** Một đơn đang chờ đã quá hạn → expired. Trả true nếu vừa đổi. */
  async expireIfOverdue(orderId: Types.ObjectId) {
    const now = new Date();
    const result = await this.orders.updateOne(
      { _id: orderId, paymentStatus: 'pending', expiresAt: { $lte: now } },
      { $set: { paymentStatus: 'expired' } },
    );
    return result.modifiedCount > 0;
  }

  /** Chuyển mọi đơn chuyển khoản quá hạn sang expired; trả về số đơn đã đổi. */
  async expirePendingBankOrders() {
    const result = await this.orders
      .updateMany(
        {
          paymentMethod: 'bank',
          paymentStatus: 'pending',
          expiresAt: { $lte: new Date() },
        },
        { $set: { paymentStatus: 'expired' } },
      )
      .exec();
    return result.modifiedCount;
  }
}
