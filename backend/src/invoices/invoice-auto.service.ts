import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { OrderLookupService } from '../orders/order-lookup.service';
import { InvoicesService } from './invoices.service';
import { Invoice, InvoiceDocument } from './schemas/invoice.schema';

const INTERVAL_MS = 60_000;
/** Chỉ xét đơn mới thu tiền gần đây, tránh phát hành hàng loạt cho đơn cũ khi khởi động. */
const LOOKBACK_MS = 2 * 24 * 60 * 60 * 1000;

/**
 * Job nền: tự phát hành + gửi hóa đơn cho đơn vừa thu đủ tiền.
 * Chuyển khoản được xử lý ngay khi nhận tiền; job này bắt các đơn COD (hóa đơn lập khi giao hàng
 * và xác nhận đã thu tiền) và đơn chuyển khoản bị lỡ.
 */
@Injectable()
export class InvoiceAutoService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(InvoiceAutoService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    @InjectModel(Invoice.name)
    private readonly invoices: Model<InvoiceDocument>,
    private readonly orders: OrderLookupService,
    private readonly service: InvoicesService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.run();
    }, INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async run() {
    if (this.running) return 0;
    this.running = true;
    let issued = 0;
    try {
      const existing: Types.ObjectId[] =
        await this.invoices.distinct('orderId');
      const pending = await this.orders.findPaidSince(
        new Date(Date.now() - LOOKBACK_MS),
        existing,
        20,
      );
      for (const order of pending) {
        await this.service.issueAndSendForOrder(order._id.toString());
        issued += 1;
      }
    } catch (error) {
      this.logger.error(
        `Job hóa đơn lỗi: ${error instanceof Error ? error.message : String(error)}`,
      );
    } finally {
      this.running = false;
    }
    return issued;
  }
}
