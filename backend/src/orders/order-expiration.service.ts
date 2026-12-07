import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { OrderReconciliationService } from './order-reconciliation.service';

const EXPIRATION_INTERVAL_MS = 60_000;

/**
 * Job nền: mỗi phút chuyển đơn chuyển khoản quá hạn sang `expired`.
 * Chạy trong process backend, nên khi chạy nhiều instance mỗi instance đều chạy job này.
 */
@Injectable()
export class OrderExpirationService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(OrderExpirationService.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly reconciliation: OrderReconciliationService) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.expirePendingOrders();
    }, EXPIRATION_INTERVAL_MS);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async expirePendingOrders() {
    try {
      const expired = await this.reconciliation.expirePendingBankOrders();
      if (expired > 0) {
        this.logger.log(`Expired ${expired} pending payment(s).`);
      }
    } catch (error) {
      this.logger.error(
        `Could not expire pending payments: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
    }
  }
}
