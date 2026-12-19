import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ORDER_STATUS_LABELS } from './order-status';
import { Order, OrderDocument } from './schemas/order.schema';

const TIMEZONE = 'Asia/Ho_Chi_Minh';
/** Doanh thu tính trên đơn đã thanh toán (chuyển khoản đã nhận / COD đã giao) và không bị huỷ, hoàn. */
const REVENUE_MATCH = {
  paymentStatus: 'paid',
  status: { $nin: ['cancelled', 'returned'] },
};

export type SeriesUnit = 'hour' | 'day' | 'month';

/** Số liệu đơn hàng cho dashboard (UC38), báo cáo (UC39) và thống kê miễn phí vận chuyển (UC30). */
@Injectable()
export class OrderAnalyticsService {
  constructor(
    @InjectModel(Order.name) private readonly orders: Model<OrderDocument>,
  ) {}

  async summary(from: Date, to: Date) {
    const range = { createdAt: { $gte: from, $lt: to } };
    const [revenue, statuses] = await Promise.all([
      this.orders.aggregate<{ revenue: number; orders: number }>([
        { $match: { ...range, ...REVENUE_MATCH } },
        {
          $group: {
            _id: null,
            revenue: { $sum: '$totalPrice' },
            orders: { $sum: 1 },
          },
        },
      ]),
      this.orders.aggregate<{ _id: string; count: number }>([
        { $match: range },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);
    const byStatus = Object.fromEntries(
      statuses.map((row) => [row._id, row.count]),
    );
    const totalOrders = statuses.reduce((sum, row) => sum + row.count, 0);
    const paid = revenue[0] ?? { revenue: 0, orders: 0 };
    return {
      revenue: paid.revenue,
      paidOrders: paid.orders,
      orders: totalOrders,
      cancelled: (byStatus.cancelled ?? 0) + (byStatus.returned ?? 0),
      averageOrderValue: paid.orders
        ? Math.round(paid.revenue / paid.orders)
        : 0,
      byStatus,
    };
  }

  /**
   * Lãi gộp của đơn đã thu tiền: tiền hàng (sau giảm giá) − giá vốn chụp lúc bán.
   * Dòng hàng chưa có giá vốn (bán trước khi nhập giá vốn) tính giá vốn 0 và được đếm riêng để cảnh báo.
   */
  async grossProfit(from: Date, to: Date) {
    const match = { createdAt: { $gte: from, $lt: to }, ...REVENUE_MATCH };
    const [lines, discounts] = await Promise.all([
      this.orders.aggregate<{
        goods: number;
        cost: number;
        missingCostItems: number;
      }>([
        { $match: match },
        { $unwind: '$items' },
        {
          $group: {
            _id: null,
            goods: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
            cost: {
              $sum: {
                $multiply: [
                  { $ifNull: ['$items.costPrice', 0] },
                  '$items.quantity',
                ],
              },
            },
            missingCostItems: {
              $sum: {
                $cond: [
                  { $gt: ['$items.costPrice', null] },
                  0,
                  '$items.quantity',
                ],
              },
            },
          },
        },
      ]),
      this.orders.aggregate<{ discount: number }>([
        { $match: match },
        { $group: { _id: null, discount: { $sum: '$discount' } } },
      ]),
    ]);
    const goods = (lines[0]?.goods ?? 0) - (discounts[0]?.discount ?? 0);
    const cost = lines[0]?.cost ?? 0;
    const profit = goods - cost;
    return {
      goodsRevenue: goods,
      cost,
      grossProfit: profit,
      margin: goods > 0 ? Math.round((profit / goods) * 1000) / 10 : 0,
      missingCostItems: lines[0]?.missingCostItems ?? 0,
    };
  }

  /** Số đơn, số đơn đã thu tiền, tổng chi tiêu và lần mua gần nhất của từng khách (file xuất khách hàng). */
  async customerStats(userIds: Types.ObjectId[]) {
    const rows = await this.orders.aggregate<{
      _id: Types.ObjectId;
      orders: number;
      paidOrders: number;
      spent: number;
      lastOrderAt: Date;
    }>([
      { $match: { userId: { $in: userIds } } },
      {
        $group: {
          _id: '$userId',
          orders: { $sum: 1 },
          paidOrders: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'paid'] },
                    { $not: { $in: ['$status', ['cancelled', 'returned']] } },
                  ],
                },
                1,
                0,
              ],
            },
          },
          spent: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'paid'] },
                    { $not: { $in: ['$status', ['cancelled', 'returned']] } },
                  ],
                },
                '$totalPrice',
                0,
              ],
            },
          },
          lastOrderAt: { $max: '$createdAt' },
        },
      },
    ]);
    return new Map(rows.map((row) => [row._id.toString(), row]));
  }

  async revenueSeries(from: Date, to: Date, unit: SeriesUnit) {
    const format =
      unit === 'hour' ? '%H:00' : unit === 'day' ? '%Y-%m-%d' : '%Y-%m';
    const rows = await this.orders.aggregate<{
      _id: string;
      revenue: number;
      orders: number;
    }>([
      { $match: { createdAt: { $gte: from, $lt: to }, ...REVENUE_MATCH } },
      {
        $group: {
          _id: {
            $dateToString: { format, date: '$createdAt', timezone: TIMEZONE },
          },
          revenue: { $sum: '$totalPrice' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);
    return rows.map((row) => ({
      label: row._id,
      revenue: row.revenue,
      orders: row.orders,
    }));
  }

  topProducts(from: Date, to: Date, limit = 5) {
    return this.orders.aggregate<{
      _id: unknown;
      name: string;
      image?: string;
      quantity: number;
      revenue: number;
    }>([
      { $match: { createdAt: { $gte: from, $lt: to }, ...REVENUE_MATCH } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.productId',
          name: { $first: '$items.name' },
          image: { $first: '$items.image' },
          quantity: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
        },
      },
      { $sort: { quantity: -1 } },
      { $limit: limit },
    ]);
  }

  /** Doanh thu chi tiết theo ngày và theo phương thức thanh toán (báo cáo doanh thu in ấn). */
  async revenueBreakdown(from: Date, to: Date) {
    const match = { createdAt: { $gte: from, $lt: to }, ...REVENUE_MATCH };
    const sums = {
      orders: { $sum: 1 },
      subtotal: { $sum: { $ifNull: ['$subtotal', '$totalPrice'] } },
      discount: { $sum: { $ifNull: ['$discount', 0] } },
      shippingFee: { $sum: { $ifNull: ['$shippingFee', 0] } },
      revenue: { $sum: '$totalPrice' },
    };
    type Row = {
      _id: string;
      orders: number;
      subtotal: number;
      discount: number;
      shippingFee: number;
      revenue: number;
    };
    const [daily, byMethod] = await Promise.all([
      this.orders.aggregate<Row>([
        { $match: match },
        {
          $group: {
            _id: {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt',
                timezone: TIMEZONE,
              },
            },
            ...sums,
          },
        },
        { $sort: { _id: 1 } },
      ]),
      this.orders.aggregate<Row>([
        { $match: match },
        { $group: { _id: '$paymentMethod', ...sums } },
        { $sort: { revenue: -1 } },
      ]),
    ]);
    return { daily, byMethod };
  }

  /** Thống kê miễn phí vận chuyển (UC30 bước 7). */
  async freeShippingStats(from?: Date, to?: Date) {
    const match: Record<string, unknown> = {
      shippingDiscount: { $gt: 0 },
      status: { $ne: 'cancelled' },
    };
    if (from || to)
      match.createdAt = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lt: to } : {}),
      };
    const rows = await this.orders.aggregate<{
      _id: string;
      ruleName: string;
      orders: number;
      discount: number;
      revenue: number;
    }>([
      { $match: match },
      {
        $group: {
          _id: '$shippingRuleId',
          ruleName: { $first: '$shippingRuleName' },
          orders: { $sum: 1 },
          discount: { $sum: '$shippingDiscount' },
          revenue: { $sum: '$totalPrice' },
        },
      },
      { $sort: { orders: -1 } },
    ]);
    return {
      orders: rows.reduce((sum, row) => sum + row.orders, 0),
      discount: rows.reduce((sum, row) => sum + row.discount, 0),
      byRule: rows.map((row) => ({
        ruleId: row._id,
        ruleName: row.ruleName,
        orders: row.orders,
        discount: row.discount,
        revenue: row.revenue,
      })),
    };
  }

  /** Dòng xuất báo cáo đơn hàng / vận chuyển (UC39). */
  async exportOrders(from: Date, to: Date) {
    const orders = await this.orders
      .find({ createdAt: { $gte: from, $lt: to } })
      .sort({ createdAt: 1 })
      .select(
        'code createdAt shippingAddress items subtotal discount shippingFee totalPrice status paymentMethod paymentStatus couponCode',
      )
      .lean();
    return orders.map((order) => [
      order.code,
      order.createdAt?.toISOString(),
      order.shippingAddress.receiver,
      order.shippingAddress.phone,
      order.shippingAddress.provinceName ?? '',
      order.items.reduce((sum, item) => sum + item.quantity, 0),
      order.subtotal ?? 0,
      order.discount ?? 0,
      order.shippingFee ?? 0,
      order.totalPrice,
      order.paymentMethod === 'cod' ? 'COD' : 'Chuyển khoản',
      order.paymentStatus,
      ORDER_STATUS_LABELS[order.status] ?? order.status,
      order.couponCode ?? '',
    ]);
  }

  async exportShipping(from: Date, to: Date) {
    const orders = await this.orders
      .find({
        createdAt: { $gte: from, $lt: to },
        'shipment.trackingCode': { $exists: true, $ne: null },
      })
      .sort({ createdAt: 1 })
      .select(
        'code shipment shippingAddress shippingFee shippingFeeOriginal shippingDiscount shippingRuleName status paymentMethod totalPrice deliveredAt',
      )
      .lean();
    return orders.map((order) => [
      order.code,
      order.shipment?.trackingCode,
      order.shippingAddress.provinceName ?? '',
      order.shipment?.statusName ?? '',
      ORDER_STATUS_LABELS[order.status] ?? order.status,
      order.shippingFeeOriginal ?? 0,
      order.shippingDiscount ?? 0,
      order.shippingFee ?? 0,
      order.shipment?.fee ?? 0,
      order.paymentMethod === 'cod' ? order.totalPrice : 0,
      order.shippingRuleName ?? '',
      order.deliveredAt?.toISOString() ?? '',
    ]);
  }
}
