import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { OrderCodeService } from './order-code.service';
import { OrderPaymentSummary, PreparePaymentInput } from './orders.types';
import { Order, OrderDocument } from './schemas/order.schema';

/** Thanh toán của đơn đã đặt (UC15): cấp lại thông tin QR, đổi sang COD, tra trạng thái công khai. */
@Injectable()
export class OrderPaymentService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly orderCodes: OrderCodeService,
  ) {}

  /** Lấy lại thông tin thanh toán / đổi phương thức cho đơn đang chờ thanh toán. */
  async preparePayment(
    orderId: string,
    userId: string,
    input: PreparePaymentInput,
  ): Promise<OrderPaymentSummary> {
    if (!isValidObjectId(orderId))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders
      .findOne({ _id: orderId, userId: new Types.ObjectId(userId) })
      .exec();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    if (
      order.status !== 'awaiting_payment' ||
      order.paymentStatus !== 'pending'
    ) {
      throw new ConflictException('Đơn hàng không còn chờ thanh toán.');
    }
    // Chuyển thiếu cũng bị đánh dấu đối soát, nhưng khách vẫn cần QR của phần còn thiếu để chuyển bù.
    const received = order.receivedAmount ?? 0;
    const partiallyPaid = received > 0 && received < order.totalPrice;
    if (order.manualReview && !partiallyPaid)
      throw new ConflictException('Đơn hàng đang chờ đối soát thủ công.');
    const now = new Date();
    if (order.expiresAt && order.expiresAt <= now) {
      throw new ConflictException(
        'Đơn hàng đã quá hạn thanh toán và sẽ được huỷ tự động.',
      );
    }

    const { paymentMethod } = input;
    if (paymentMethod === 'cod') {
      const switched = await this.orders.findOneAndUpdate(
        {
          _id: order._id,
          status: 'awaiting_payment',
          paymentStatus: 'pending',
          receivedAmount: { $in: [0, null] },
        },
        {
          $set: {
            paymentMethod: 'cod',
            status: 'pending',
            codAmount: order.totalPrice,
          },
          $unset: { expiresAt: 1 },
          $push: {
            statusHistory: {
              status: 'pending',
              at: now,
              by: 'customer',
              note: 'Đổi sang thanh toán khi nhận hàng',
            },
          },
        },
        { new: true },
      );
      if (!switched)
        throw new ConflictException(
          'Không thể đổi phương thức thanh toán cho đơn này.',
        );
      return this.toSummary(switched);
    }
    return this.toSummary(order);
  }

  /** Trạng thái thanh toán công khai theo mã đơn (trang QR tự kiểm tra). */
  async getPaymentStatus(code: string) {
    if (!this.orderCodes.isValid(code)) return { status: 'not_found' as const };
    const order = await this.orders
      .findOne(
        { code },
        {
          paymentStatus: 1,
          status: 1,
          expiresAt: 1,
          receivedAmount: 1,
          totalPrice: 1,
        },
      )
      .lean();
    if (!order) return { status: 'not_found' as const };
    const received = order.receivedAmount ?? 0;
    const total = order.totalPrice;
    if (order.paymentStatus === 'paid')
      return {
        status: 'paid' as const,
        orderStatus: order.status,
        received,
        total,
      };
    if (
      order.status === 'cancelled' ||
      (order.expiresAt && order.expiresAt <= new Date())
    ) {
      return {
        status: 'expired' as const,
        orderStatus: order.status,
        received,
        total,
      };
    }
    // Khách đã chuyển nhưng chưa đủ: báo rõ còn thiếu bao nhiêu thay vì để trang QR im lặng.
    if (order.paymentStatus === 'pending' && received > 0 && received < total) {
      return {
        status: 'partial' as const,
        orderStatus: order.status,
        received,
        total,
      };
    }
    return {
      status: order.paymentStatus,
      orderStatus: order.status,
      received,
      total,
    };
  }

  private toSummary(order: OrderDocument): OrderPaymentSummary {
    return {
      orderId: order._id.toString(),
      paymentMethod: order.paymentMethod,
      code: order.code ?? '',
      subtotal: order.subtotal ?? order.totalPrice,
      discount: order.discount ?? 0,
      shippingFee: order.shippingFee ?? 0,
      codAmount: order.codAmount ?? 0,
      amount:
        order.totalPrice -
        (order.paymentMethod === 'bank' ? (order.receivedAmount ?? 0) : 0),
      expiresAt: order.expiresAt,
      shipping: order.shipping,
    };
  }
}
