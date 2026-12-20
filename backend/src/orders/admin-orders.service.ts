import { NotFoundException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  escapeRegex,
  parseDate,
  parsePagination,
} from '../common/query/pagination';
import { UsersService } from '../users/users.service';
import { AdminOrdersQueryDto } from './dto/admin-order.dto';
import { withoutCosts } from './order-costs';
import { RefundsService } from '../refunds/refunds.service';
import { ORDER_STATUS_LABELS } from './order-status';
import { Order, OrderDocument } from './schemas/order.schema';

const ADMIN_LIST_FIELDS =
  'code userId items shippingAddress subtotal discount shippingFee totalPrice status paymentMethod paymentStatus createdAt expiresAt paidAt receivedAmount manualReview manualReviewReason shipment.trackingCode shipment.statusName channel deliveryMethod createdBy';

/** Truy vấn đơn hàng cho trang quản trị (UC27): lọc, tìm kiếm, phân trang, chi tiết. */
@Injectable()
export class AdminOrdersService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
    private readonly users: UsersService,
    private readonly refunds: RefundsService,
  ) {}

  /** Số đơn đang chờ nhân viên xử lý (chờ xác nhận + đã xác nhận chưa lên vận đơn) — hiện làm huy hiệu ở menu. */
  async countActionable() {
    const count = await this.orders
      .countDocuments({ status: { $in: ['pending', 'confirmed'] } })
      .exec();
    return { count };
  }

  async list(query: AdminOrdersQueryDto) {
    const { page, limit, skip } = parsePagination(
      query.page,
      query.limit,
      50,
      20,
    );
    const filter: Record<string, unknown> = {};
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.status) filter.status = query.status;
    if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;
    if (query.userId) filter.userId = new Types.ObjectId(query.userId);
    if (query.manualReview) filter.manualReview = true;
    // Đơn cũ chưa có trường `channel` → coi là đặt trên web.
    if (query.channel)
      filter.channel =
        query.channel === 'web' ? { $in: ['web', null] } : query.channel;
    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from || to) {
      filter.createdAt = {
        ...(from ? { $gte: from } : {}),
        ...(to
          ? {
              $lte: new Date(
                to.getTime() + (query.to?.length === 10 ? 86_399_999 : 0),
              ),
            }
          : {}),
      };
    }
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { code: expression },
        { 'shippingAddress.receiver': expression },
        { 'shippingAddress.phone': expression },
        { 'shipment.trackingCode': expression },
      ];
    }

    const [data, total, counts] = await Promise.all([
      this.orders
        .find(filter)
        .select(ADMIN_LIST_FIELDS)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.orders.countDocuments(filter).exec(),
      this.orders.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);
    return {
      data: data.map((order) => ({
        ...withoutCosts(order),
        statusLabel: ORDER_STATUS_LABELS[order.status],
      })),
      total,
      page,
      limit,
      counts: Object.fromEntries(counts.map((row) => [row._id, row.count])),
    };
  }

  async detail(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy đơn hàng.');
    const order = await this.orders.findById(id).lean();
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    const [[customer], returnRefund] = await Promise.all([
      this.users.findContacts([order.userId.toString()]),
      this.refunds.returnSummary(order._id),
    ]);
    return {
      ...withoutCosts(order),
      statusLabel: ORDER_STATUS_LABELS[order.status],
      customer: customer ?? null,
      returnRefund,
    };
  }
}
