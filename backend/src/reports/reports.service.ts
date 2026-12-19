import {
  BadRequestException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { toCsv } from '../common/export/csv';
import { toXlsx } from '../common/export/xlsx';
import { revenueReportXlsx } from './revenue-report-sheet';
import { parseDate } from '../common/query/pagination';
import { OrderAnalyticsService } from '../orders/order-analytics.service';
import { PaymentTransactionsService } from '../payments/payment-transactions.service';
import { ProductStockService } from '../products/product-stock.service';
import { StoreSettingsService } from '../settings/store-settings.service';
import { UsersService } from '../users/users.service';
import {
  DashboardQueryDto,
  ExportReportDto,
  FreeShippingStatsQueryDto,
} from './dto/report.dto';
import { RevenueReportService } from './revenue-report.service';
import { percentChange, rangeOf } from './report-range';

const MAX_EXPORT_DAYS = 366;
const PREVIEW_ROWS = 200;

/** Dashboard tổng quan (UC38) và xuất báo cáo CSV (UC39). */
@Injectable()
export class ReportsService {
  constructor(
    private readonly analytics: OrderAnalyticsService,
    private readonly transactions: PaymentTransactionsService,
    private readonly stock: ProductStockService,
    private readonly users: UsersService,
    private readonly settings: StoreSettingsService,
    private readonly revenue: RevenueReportService,
  ) {}

  async dashboard(query: DashboardQueryDto) {
    const range = rangeOf(query.range ?? 'month', new Date());
    const { lowStockThreshold: threshold } = await this.settings.get();
    const [
      current,
      previous,
      series,
      topProducts,
      lowStock,
      newCustomers,
      previousCustomers,
      freeShipping,
      profit,
      previousProfit,
    ] = await Promise.all([
      this.analytics.summary(range.from, range.to),
      this.analytics.summary(range.previousFrom, range.from),
      this.analytics.revenueSeries(range.from, range.to, range.unit),
      this.analytics.topProducts(range.from, range.to, 5),
      this.stock.lowStock(threshold, 8),
      this.users.countNewCustomers(range.from, range.to),
      this.users.countNewCustomers(range.previousFrom, range.from),
      this.analytics.freeShippingStats(range.from, range.to),
      this.analytics.grossProfit(range.from, range.to),
      this.analytics.grossProfit(range.previousFrom, range.from),
    ]);
    return {
      range: {
        key: query.range ?? 'month',
        from: range.from,
        to: range.to,
        unit: range.unit,
      },
      kpis: {
        revenue: {
          value: current.revenue,
          change: percentChange(current.revenue, previous.revenue),
        },
        orders: {
          value: current.orders,
          change: percentChange(current.orders, previous.orders),
        },
        averageOrderValue: {
          value: current.averageOrderValue,
          change: percentChange(
            current.averageOrderValue,
            previous.averageOrderValue,
          ),
        },
        newCustomers: {
          value: newCustomers,
          change: percentChange(newCustomers, previousCustomers),
        },
        cancelled: {
          value: current.cancelled,
          change: percentChange(current.cancelled, previous.cancelled),
        },
        grossProfit: {
          value: profit.grossProfit,
          change: percentChange(profit.grossProfit, previousProfit.grossProfit),
          margin: profit.margin,
          missingCostItems: profit.missingCostItems,
        },
      },
      byStatus: current.byStatus,
      series,
      topProducts,
      lowStock: { threshold, items: lowStock },
      freeShipping,
    };
  }

  freeShippingStats(query: FreeShippingStatsQueryDto) {
    return this.analytics.freeShippingStats(
      parseDate(query.from),
      parseDate(query.to),
    );
  }

  /** Kiểm tra và đổi khoảng ngày của báo cáo (giờ VN, tối đa 1 năm). */
  private resolveRange(dto: ExportReportDto) {
    const from = parseDate(dto.from);
    const toInput = parseDate(dto.to);
    if (!from || !toInput)
      throw new BadRequestException('Khoảng thời gian không hợp lệ.');
    // `to` dạng YYYY-MM-DD → hết ngày đó (giờ VN).
    const to =
      dto.to.length === 10
        ? new Date(Date.parse(`${dto.to}T00:00:00+07:00`) + 86_400_000)
        : toInput;
    const start =
      dto.from.length === 10 ? new Date(`${dto.from}T00:00:00+07:00`) : from;
    if (start >= to)
      throw new BadRequestException('Ngày bắt đầu phải trước ngày kết thúc.');
    if (to.getTime() - start.getTime() > MAX_EXPORT_DAYS * 86_400_000)
      throw new BadRequestException('Chỉ xuất tối đa 1 năm mỗi lần.');
    return { start, to };
  }

  /** Báo cáo doanh thu theo mẫu in ấn (tổng hợp, theo phương thức, theo ngày, top sản phẩm). */
  async revenueReport(dto: ExportReportDto) {
    const { start, to } = this.resolveRange(dto);
    return this.revenue.build(start, to);
  }

  /** Xem trước báo cáo trước khi xuất Excel/PDF: tiêu đề cột, tối đa 200 dòng đầu và tổng số dòng. */
  async preview(dto: ExportReportDto) {
    const { start, to } = this.resolveRange(dto);
    const { headers, rows } = await this.buildRows(dto.type, start, to);
    if (!rows.length)
      throw new NotFoundException(
        'Không có dữ liệu trong khoảng thời gian đã chọn.',
      );
    return {
      headers,
      total: rows.length,
      rows: rows
        .slice(0, PREVIEW_ROWS)
        .map((row) =>
          row.map((cell) =>
            cell instanceof Date
              ? cell.toISOString()
              : ((cell as string | number | boolean | null | undefined) ?? ''),
          ),
        ),
    };
  }

  /** Xuất CSV; không có dữ liệu trong khoảng → 404 (UC39 ngoại lệ). */
  async export(dto: ExportReportDto) {
    const { start, to } = this.resolveRange(dto);
    const { headers, rows } = await this.buildRows(dto.type, start, to);
    if (!rows.length)
      throw new NotFoundException(
        'Không có dữ liệu trong khoảng thời gian đã chọn.',
      );
    const base = `bao-cao-${dto.type}-${dto.from}_${dto.to}`;
    if (dto.format === 'csv') {
      return new StreamableFile(Buffer.from(toCsv(headers, rows), 'utf8'), {
        type: 'text/csv; charset=utf-8',
        disposition: `attachment; filename="${base}.csv"`,
      });
    }
    // Báo cáo doanh thu: cùng mẫu với bản in/PDF (BC-DT-01), không phải bảng thô.
    const workbook =
      dto.type === 'revenue'
        ? revenueReportXlsx(
            await this.revenue.build(start, to),
            dto.from,
            dto.to,
          )
        : toXlsx(headers, rows);
    return new StreamableFile(workbook, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename="${base}.xlsx"`,
    });
  }

  private async buildRows(
    type: ExportReportDto['type'],
    from: Date,
    to: Date,
  ): Promise<{ headers: string[]; rows: unknown[][] }> {
    switch (type) {
      case 'revenue': {
        const series = await this.analytics.revenueSeries(from, to, 'day');
        return {
          headers: ['Ngày', 'Số đơn đã thanh toán', 'Doanh thu (VND)'],
          rows: series.map((row) => [row.label, row.orders, row.revenue]),
        };
      }
      case 'orders':
        return {
          headers: [
            'Mã đơn',
            'Ngày tạo',
            'Người nhận',
            'SĐT',
            'Tỉnh/TP',
            'Số SP',
            'Tạm tính',
            'Giảm giá',
            'Phí ship',
            'Tổng tiền',
            'Thanh toán',
            'TT thanh toán',
            'Trạng thái',
            'Mã giảm giá',
          ],
          rows: await this.analytics.exportOrders(from, to),
        };
      case 'shipping':
        return {
          headers: [
            'Mã đơn',
            'Mã vận đơn',
            'Tỉnh/TP',
            'Trạng thái VTP',
            'Trạng thái đơn',
            'Phí ship gốc',
            'Miễn phí ship',
            'Khách trả',
            'Cước VTP',
            'Thu hộ',
            'Quy tắc freeship',
            'Ngày giao',
          ],
          rows: await this.analytics.exportShipping(from, to),
        };
      case 'transactions':
        return {
          headers: [
            'Mã giao dịch',
            'Thời gian',
            'Số tiền',
            'Mã đơn',
            'Kết quả đối soát',
            'Nội dung',
            'Ghi chú',
          ],
          rows: await this.transactions.exportRows(from, to),
        };
      case 'inventory': {
        const stock = await this.stock.allStock();
        return {
          headers: ['Sản phẩm', 'SKU', 'Giá bán', 'Tồn kho', 'Đang bán'],
          rows: stock.map((row) => [
            row.name,
            row.sku,
            row.price,
            row.stock,
            row.isActive ? 'Có' : 'Không',
          ]),
        };
      }
    }
  }
}
