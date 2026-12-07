import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AdminOrderQuery } from './orders.types';
import { Order, OrderDocument } from './schemas/order.schema';

const ADMIN_ORDER_FIELDS =
  'code userId items shippingAddress subtotal shippingFee codAmount shipping totalPrice status paymentMethod paymentStatus createdAt updatedAt expiresAt paidAt sepayTransactionId referenceCode receivedAmount manualReview manualReviewReason source';

/** Truy vấn đơn hàng cho trang quản trị: lọc, tìm kiếm, phân trang. */
@Injectable()
export class AdminOrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
  ) {}

  async list(params: AdminOrderQuery) {
    const page = Math.max(1, Number.parseInt(params.page || '1', 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, Number.parseInt(params.limit || '20', 10) || 20),
    );
    const filter: Record<string, unknown> = {};
    const validPaymentStatuses = ['pending', 'paid', 'expired'];
    const validOrderStatuses = [
      'pending',
      'confirmed',
      'shipping',
      'delivered',
      'cancelled',
    ];

    if (validPaymentStatuses.includes(params.paymentStatus || '')) {
      filter.paymentStatus = params.paymentStatus;
    }
    if (validOrderStatuses.includes(params.status || '')) {
      filter.status = params.status;
    }

    const search = params.search?.trim();
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const expression = new RegExp(escaped, 'i');
      filter.$or = [
        { code: expression },
        { 'shippingAddress.receiver': expression },
        { 'shippingAddress.phone': expression },
      ];
    }

    const [data, total] = await Promise.all([
      this.orders
        .find(filter)
        .select(ADMIN_ORDER_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.orders.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit };
  }
}
