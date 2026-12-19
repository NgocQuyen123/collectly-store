import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OrderCodeService } from './order-code.service';
import { Order, OrderDocument } from './schemas/order.schema';

export type ReceivedTransfer = {
  amount: number;
  transactionId: string;
  referenceCode?: string;
  /** Thời điểm ngân hàng ghi nhận; không có thì dùng thời điểm nhận webhook. */
  at: Date;
};

/**
 * Đối soát thanh toán chuyển khoản (UC15, UC32), dùng bởi module payments.
 * Mọi thay đổi là update có điều kiện (nguyên tử) để chịu được webhook / job chạy song song.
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
    return this.orders.findOne({ code: code.trim().toUpperCase() }).lean();
  }

  /**
   * Cộng dồn tiền nhận cho đơn đang chờ thanh toán và còn hạn tại thời điểm chuyển.
   * Trả null nếu đơn không còn chờ (đã thanh toán / đã huỷ / quá hạn).
   */
  addReceived(orderId: Types.ObjectId, transfer: ReceivedTransfer) {
    return this.orders
      .findOneAndUpdate(
        {
          _id: orderId,
          paymentMethod: 'bank',
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          expiresAt: { $gte: transfer.at },
        },
        {
          $inc: { receivedAmount: transfer.amount },
          $set: {
            sepayTransactionId: transfer.transactionId,
            referenceCode: transfer.referenceCode,
          },
        },
        { new: true },
      )
      .lean();
  }

  /** Đủ tiền → "Đã thanh toán", đơn chuyển sang "Chờ xác nhận". */
  markPaid(orderId: Types.ObjectId, paidAt: Date) {
    return this.orders
      .findOneAndUpdate(
        {
          _id: orderId,
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          $expr: { $gte: ['$receivedAmount', '$totalPrice'] },
        },
        {
          $set: {
            status: 'pending',
            paymentStatus: 'paid',
            paidAt,
            manualReview: false,
          },
          $unset: { manualReviewReason: 1, expiresAt: 1 },
          $push: {
            statusHistory: {
              status: 'pending',
              at: paidAt,
              by: 'SePay',
              note: 'Đã nhận đủ tiền chuyển khoản',
            },
          },
        },
        { new: true },
      )
      .lean();
  }

  /** Đơn chuyển khoản đã thanh toán đủ → tự xác nhận (không chờ nhân viên bấm). */
  autoConfirm(orderId: Types.ObjectId, at: Date = new Date()) {
    return this.orders
      .findOneAndUpdate(
        {
          _id: orderId,
          status: 'pending',
          paymentStatus: 'paid',
          paymentMethod: 'bank',
        },
        {
          $set: { status: 'confirmed', confirmedAt: at },
          $push: {
            statusHistory: {
              status: 'confirmed',
              at,
              by: 'system',
              note: 'Tự động xác nhận đơn đã thanh toán',
            },
          },
        },
        { new: true },
      )
      .lean();
  }

  /** Đánh dấu đơn cần admin đối soát thủ công (chuyển thiếu…). */
  async flagForManualReview(orderId: Types.ObjectId, reason: string) {
    await this.orders.updateOne(
      { _id: orderId },
      { $set: { manualReview: true, manualReviewReason: reason } },
    );
  }

  /** Đơn chuyển khoản đã quá hạn và vẫn chưa thanh toán đủ (job huỷ tự động). */
  findOverdueBankOrders(limit = 100) {
    return this.orders
      .find(
        {
          paymentMethod: 'bank',
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          expiresAt: { $lte: new Date() },
        },
        { _id: 1, code: 1 },
      )
      .limit(limit)
      .lean();
  }
}
