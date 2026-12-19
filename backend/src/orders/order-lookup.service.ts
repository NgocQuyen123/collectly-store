import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { escapeRegex } from '../common/query/pagination';
import { Order, OrderDocument } from './schemas/order.schema';

/** Truy vấn đơn hàng cho module khác (đánh giá, đổi trả, chat, chiến dịch, khách hàng). */
@Injectable()
export class OrderLookupService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
  ) {}

  /** Khách đã nhận được sản phẩm này chưa (điều kiện đánh giá UC18). */
  async hasDeliveredProduct(userId: string, productId: string) {
    if (!isValidObjectId(productId)) return false;
    const found = await this.orders.exists({
      userId: new Types.ObjectId(userId),
      status: 'delivered',
      'items.productId': new Types.ObjectId(productId),
    });
    return Boolean(found);
  }

  /** Sản phẩm đã nằm trong đơn nào chưa (quyết định xoá hẳn hay chỉ ẩn, UC23). */
  async productHasOrders(productId: string) {
    if (!isValidObjectId(productId)) return false;
    return Boolean(
      await this.orders.exists({
        'items.productId': new Types.ObjectId(productId),
      }),
    );
  }

  /** Đơn đã giao của chính khách (yêu cầu đổi trả UC19). */
  findDeliveredForUser(userId: string, orderId: string) {
    if (!isValidObjectId(orderId)) return Promise.resolve(null);
    return this.orders
      .findOne({
        _id: orderId,
        userId: new Types.ObjectId(userId),
        status: 'delivered',
      })
      .lean();
  }

  findById(orderId: string) {
    if (!isValidObjectId(orderId)) return Promise.resolve(null);
    return this.orders.findById(orderId).lean();
  }

  /** Đơn đã thanh toán, không bị huỷ và chưa nằm trong `excludeIds` (chờ phát hành hóa đơn). */
  async findInvoiceable(options: {
    excludeIds: Types.ObjectId[];
    search?: string;
    skip: number;
    limit: number;
  }) {
    const filter: Record<string, unknown> = {
      paymentStatus: 'paid',
      status: { $ne: 'cancelled' },
      _id: { $nin: options.excludeIds },
    };
    const search = options.search?.trim();
    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { code: pattern },
        { 'shippingAddress.receiver': pattern },
        { 'shippingAddress.phone': pattern },
      ];
    }
    const [data, total] = await Promise.all([
      this.orders
        .find(filter)
        .select(
          'code totalPrice paidAt createdAt paymentMethod shippingAddress',
        )
        .sort({ createdAt: -1 })
        .skip(options.skip)
        .limit(options.limit)
        .lean(),
      this.orders.countDocuments(filter).exec(),
    ]);
    return { data, total };
  }

  /** Đơn đã thu đủ tiền từ `since`, chưa nằm trong `excludeIds` (job tự phát hành hóa đơn). */
  findPaidSince(since: Date, excludeIds: Types.ObjectId[], limit: number) {
    return this.orders
      .find(
        {
          paymentStatus: 'paid',
          status: { $ne: 'cancelled' },
          paidAt: { $gte: since },
          _id: { $nin: excludeIds },
        },
        { _id: 1 },
      )
      .sort({ paidAt: 1 })
      .limit(limit)
      .lean();
  }

  /** Đơn gần đây của khách (hiển thị trong chat UC21 / chi tiết khách hàng UC35). */
  recentForUser(userId: string, limit = 5) {
    return this.orders
      .find({ userId: new Types.ObjectId(userId) })
      .select(
        'code totalPrice status paymentStatus createdAt items.name items.image',
      )
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
  }

  /** Tổng chi tiêu & số đơn của khách (UC35). */
  async customerStats(userId: string) {
    const [row] = await this.orders.aggregate<{
      orders: number;
      spent: number;
    }>([
      { $match: { userId: new Types.ObjectId(userId) } },
      {
        $group: {
          _id: null,
          orders: { $sum: 1 },
          spent: {
            $sum: {
              $cond: [{ $eq: ['$status', 'delivered'] }, '$totalPrice', 0],
            },
          },
        },
      },
    ]);
    return { orders: row?.orders ?? 0, spent: row?.spent ?? 0 };
  }

  /** Khách đã từng mua (đơn đã giao) — đối tượng chiến dịch "đã mua hàng" (UC37). */
  async buyerIds(productIds?: string[]) {
    const match: Record<string, unknown> = { status: 'delivered' };
    const ids = productIds
      ?.filter(isValidObjectId)
      .map((id) => new Types.ObjectId(id));
    if (ids?.length) match['items.productId'] = { $in: ids };
    const rows: Types.ObjectId[] = await this.orders.distinct('userId', match);
    return rows.map((id) => id.toString());
  }
}
