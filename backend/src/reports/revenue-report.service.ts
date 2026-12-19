import { Injectable } from '@nestjs/common';
import { OrderAnalyticsService } from '../orders/order-analytics.service';
import { StoreProfileService } from '../store-profile/store-profile.service';
import { percentChange } from './report-range';

const TOP_PRODUCTS = 10;

export type RevenueReport = Awaited<ReturnType<RevenueReportService['build']>>;

/** Báo cáo doanh thu theo mẫu in ấn: tổng hợp chỉ tiêu, theo phương thức thanh toán, theo ngày, top sản phẩm. */
@Injectable()
export class RevenueReportService {
  constructor(
    private readonly analytics: OrderAnalyticsService,
    private readonly storeProfile: StoreProfileService,
  ) {}

  async build(from: Date, to: Date) {
    const span = to.getTime() - from.getTime();
    const previousFrom = new Date(from.getTime() - span);
    const [store, current, previous, breakdown, top, profit] =
      await Promise.all([
        this.storeProfile.get(),
        this.analytics.summary(from, to),
        this.analytics.summary(previousFrom, from),
        this.analytics.revenueBreakdown(from, to),
        this.analytics.topProducts(from, to, TOP_PRODUCTS),
        this.analytics.grossProfit(from, to),
      ]);
    const sum = (key: 'subtotal' | 'discount' | 'shippingFee') =>
      breakdown.daily.reduce((total, row) => total + row[key], 0);
    return {
      store: {
        name: store.name,
        taxCode: store.taxCode,
        address: store.address,
        phone: store.phone,
      },
      generatedAt: new Date().toISOString(),
      kpis: {
        totalOrders: current.orders,
        paidOrders: current.paidOrders,
        cancelledOrders: current.cancelled,
        subtotal: sum('subtotal'),
        discount: sum('discount'),
        shippingFee: sum('shippingFee'),
        revenue: current.revenue,
        averageOrderValue: current.averageOrderValue,
        previousRevenue: previous.revenue,
        revenueChange: percentChange(current.revenue, previous.revenue),
        goodsRevenue: profit.goodsRevenue,
        cost: profit.cost,
        grossProfit: profit.grossProfit,
        margin: profit.margin,
        missingCostItems: profit.missingCostItems,
      },
      byMethod: breakdown.byMethod.map((row) => ({
        method:
          row._id === 'cod'
            ? 'Thanh toán khi nhận hàng (COD)'
            : 'Chuyển khoản ngân hàng',
        orders: row.orders,
        revenue: row.revenue,
      })),
      daily: breakdown.daily.map((row) => ({
        date: row._id,
        orders: row.orders,
        subtotal: row.subtotal,
        discount: row.discount,
        shippingFee: row.shippingFee,
        revenue: row.revenue,
      })),
      topProducts: top.map((row) => ({
        name: row.name,
        quantity: row.quantity,
        revenue: row.revenue,
      })),
    };
  }
}
