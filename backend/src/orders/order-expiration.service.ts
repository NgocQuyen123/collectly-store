import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { OrderCancellationService } from './order-cancellation.service';
import { OrderReconciliationService } from './order-reconciliation.service';

const EXPIRATION_INTERVAL_MS = 60_000;

/**
 * Job nền: mỗi phút huỷ đơn chuyển khoản quá hạn thanh toán (UC15 ngoại lệ):
 * hoàn tồn kho, trả lượt mã giảm giá, hoàn tiền phần đã chuyển (nếu có).
 * Chạy trong process backend, nên khi chạy nhiều instance mỗi instance đều chạy (update có điều kiện nên an toàn).
 */
@Injectable()
export class OrderExpirationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderExpirationService.name);
  private timer?: NodeJS.Timeout;
  private running = false;

  constructor(
    private readonly reconciliation: OrderReconciliationService,
    private readonly cancellation: OrderCancellationService,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.cancelOverdueOrders();
    }, EXPIRATION_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async cancelOverdueOrders() {
    if (this.running) return 0;
    this.running = true;
    let cancelled = 0;
    try {
      const overdue = await this.reconciliation.findOverdueBankOrders();
      for (const order of overdue) {
        try {
          await this.cancellation.cancel(
            { _id: order._id },
            {
              by: 'system',
              reason: 'Quá hạn thanh toán',
              allowedFrom: ['awaiting_payment'],
              expirePayment: true,
            },
          );
          cancelled += 1;
        } catch {
          // Đơn vừa được thanh toán / huỷ ở nơi khác — bỏ qua.
        }
      }
      if (cancelled > 0)
        this.logger.log(`Cancelled ${cancelled} overdue bank order(s).`);
    } catch (error) {
      this.logger.error(
        `Could not cancel overdue orders: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    } finally {
      this.running = false;
    }
    return cancelled;
  }
}
