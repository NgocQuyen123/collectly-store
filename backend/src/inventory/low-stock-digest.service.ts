import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { NotificationsService } from '../notifications/notifications.service';
import { ProductStockService } from '../products/product-stock.service';
import { StoreSettingsService } from '../settings/store-settings.service';
import { buildLowStockDigest, type LowStockItem } from './low-stock-digest';
import {
  InventoryAlertState,
  InventoryAlertStateDocument,
} from './schemas/inventory-alert-state.schema';

const CHECK_INTERVAL_MS = 30 * 60_000;
const FIRST_CHECK_DELAY_MS = 30_000;
const DIGEST_EVERY_MS = 24 * 60 * 60_000;
const DIGEST_KEY = 'low-stock-digest';
const MAX_LISTED = 20;

/**
 * Job nền: mỗi ngày gửi một bản tóm tắt các phiên bản đang sắp hết / hết hàng (thông báo web + email nhân viên kho).
 * Bổ sung cho cảnh báo "vừa xuống tới ngưỡng" — hàng đã thấp từ trước hoặc do đổi ngưỡng sẽ không bao giờ vượt ngưỡng
 * nên không có cảnh báo nào khác. Thời điểm gửi lần cuối lưu trong DB để khởi động lại không gửi lặp.
 */
@Injectable()
export class LowStockDigestService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(LowStockDigestService.name);
  private timer?: NodeJS.Timeout;
  private firstRun?: NodeJS.Timeout;
  private running = false;

  constructor(
    @InjectModel(InventoryAlertState.name)
    private readonly states: Model<InventoryAlertStateDocument>,
    private readonly stock: ProductStockService,
    private readonly settings: StoreSettingsService,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit() {
    this.firstRun = setTimeout(
      () => void this.sendIfDue(),
      FIRST_CHECK_DELAY_MS,
    );
    this.timer = setInterval(() => void this.sendIfDue(), CHECK_INTERVAL_MS);
    this.firstRun.unref();
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.firstRun) clearTimeout(this.firstRun);
    if (this.timer) clearInterval(this.timer);
  }

  /** Gửi bản tóm tắt nếu có hàng thấp và đã quá 24 giờ kể từ lần gửi trước. Trả `true` nếu đã gửi. */
  async sendIfDue(now = new Date()) {
    if (this.running) return false;
    this.running = true;
    try {
      const { lowStockAlert, lowStockThreshold } = await this.settings.get();
      if (!lowStockAlert) return false;
      const low = await this.stock.overview({
        lowOnly: true,
        threshold: lowStockThreshold,
      });
      if (!low.total) return false;
      if (!(await this.claim(now))) return false;

      const items = (low.data as LowStockItem[]).slice(0, MAX_LISTED);
      const digest = buildLowStockDigest(items, low.total, lowStockThreshold);
      await this.notifications
        .notifyStaff({
          type: 'system',
          title: digest.title,
          body: digest.body,
          link: '/admin/inventory',
        })
        .catch(() => undefined);
      await this.notifications.emailInventoryStaff((to) => ({
        to,
        subject: digest.title,
        text: digest.text,
        html: digest.html,
      }));
      this.logger.log(`Sent low-stock digest for ${low.total} variant(s).`);
      return true;
    } catch (error) {
      this.logger.error(
        `Could not send low-stock digest: ${error instanceof Error ? error.message : 'Unknown error'}`,
      );
      return false;
    } finally {
      this.running = false;
    }
  }

  /** Giành quyền gửi (nguyên tử): chỉ một tiến trình thắng trong mỗi 24 giờ. */
  private async claim(now: Date) {
    try {
      const claimed = await this.states.findOneAndUpdate(
        {
          key: DIGEST_KEY,
          sentAt: { $lte: new Date(now.getTime() - DIGEST_EVERY_MS) },
        },
        { $set: { sentAt: now } },
        { upsert: true, new: true },
      );
      return Boolean(claimed);
    } catch (error) {
      // Đã có bản ghi còn mới (upsert đụng khoá duy nhất) → chưa tới hạn gửi.
      if (isDuplicateKey(error)) return false;
      throw error;
    }
  }
}
