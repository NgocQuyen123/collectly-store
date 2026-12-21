import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { parsePagination } from '../common/query/pagination';
import { emailLayout, escapeHtml } from '../common/mail/email-layout';
import { NotificationsService } from '../notifications/notifications.service';
import {
  ProductStockService,
  type StockLine,
} from '../products/product-stock.service';
import { StoreSettingsService } from '../settings/store-settings.service';
import { UsersService } from '../users/users.service';
import { crossedLowStock } from './cost';
import {
  AdjustStockDto,
  InventoryLogQueryDto,
  InventoryQueryDto,
  SetCostDto,
} from './dto/inventory.dto';
import { InventoryCostService } from './inventory-cost.service';
import {
  INVENTORY_LOG_TYPES,
  InventoryLog,
  InventoryLogDocument,
  type InventoryLogType,
} from './schemas/inventory-log.schema';

export type InventoryLine = StockLine & { name: string };
export type ReceiptLine = InventoryLine & { unitCost: number };

/**
 * Cổng duy nhất thay đổi tồn kho: trừ/hoàn khi đặt/huỷ đơn, nhập hàng, điều chỉnh.
 * Mỗi thay đổi đều ghi `inventory_logs` để đối chiếu; xuống dưới ngưỡng thì báo nhân viên.
 */
@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    @InjectModel(InventoryLog.name)
    private readonly logs: Model<InventoryLogDocument>,
    private readonly stock: ProductStockService,
    private readonly costs: InventoryCostService,
    private readonly settings: StoreSettingsService,
    private readonly notifications: NotificationsService,
    private readonly users: UsersService,
  ) {}

  async overview(query: InventoryQueryDto) {
    const { lowStockThreshold } = await this.settings.get();
    const page = await this.stock.overview({
      search: query.search,
      lowOnly: query.lowOnly === 'true',
      threshold: lowStockThreshold,
      page: query.page,
    });
    const rows = page.data as { sku: string }[];
    const costs = await this.costs.costsFor(rows.map((row) => row.sku));
    return {
      ...page,
      data: rows.map((row) => ({ ...row, costPrice: costs.get(row.sku) })),
    };
  }

  /** Số phiên bản đang sắp hết hoặc hết hàng theo ngưỡng cài đặt (huy hiệu ở menu quản trị). */
  async countLowStock() {
    const { lowStockThreshold } = await this.settings.get();
    return this.stock.countLowStock(lowStockThreshold);
  }

  /** Nhập hàng / điều chỉnh tồn kho (UC26). */
  async adjust(dto: AdjustStockDto, actorId: string) {
    if (dto.type === 'import' && dto.quantity < 0)
      throw new BadRequestException('Số lượng nhập phải lớn hơn 0');
    const result = await this.stock.adjust(
      dto.productId,
      dto.sku,
      dto.quantity,
    );
    const actor = await this.users.findAccessById(actorId);
    await this.logs.create({
      productId: new Types.ObjectId(dto.productId),
      productName: result.productName,
      sku: dto.sku,
      change: dto.quantity,
      stockAfter: result.stock,
      type: dto.type,
      note: dto.note.trim(),
      actorId: new Types.ObjectId(actorId),
      actorName: actor?.name,
    });
    if (dto.quantity < 0) {
      void this.alertLowStock([
        {
          name: result.productName,
          sku: dto.sku,
          before: result.stock - dto.quantity,
          after: result.stock,
        },
      ]);
    }
    return result;
  }

  /** Đặt giá vốn tay cho một SKU (hàng tồn từ trước khi có phiếu nhập). */
  async setCost(dto: SetCostDto, actorId: string) {
    const actor = await this.users.findAccessById(actorId);
    return this.costs.setCost(
      dto.productId,
      dto.sku,
      dto.costPrice,
      actor?.name,
    );
  }

  /** Giá vốn hiện tại theo SKU, để chụp vào dòng hàng của đơn và tính lãi. */
  costsFor(skus: string[]) {
    return this.costs.costsFor(skus);
  }

  /**
   * Nhập hàng theo phiếu nhập: cộng tồn kho, tính lại giá vốn bình quân, ghi nhật ký kho.
   * Dòng lỗi (SKU không tồn tại) dừng phiếu; các dòng trước đó đã được cộng — phiếu nhập kiểm tra SKU trước khi gọi.
   */
  async receive(lines: ReceiptLine[], reference: string, actorId: string) {
    const actor = await this.users.findAccessById(actorId);
    const results: { sku: string; stock: number; costPrice: number }[] = [];
    for (const line of lines) {
      const result = await this.stock.adjust(
        line.productId,
        line.sku,
        line.quantity,
      );
      const costPrice = await this.costs.applyReceipt(
        line.productId,
        line.sku,
        result.stock - line.quantity,
        line.quantity,
        line.unitCost,
        actor?.name,
      );
      await this.logs.create({
        productId: new Types.ObjectId(line.productId),
        productName: result.productName,
        sku: line.sku,
        change: line.quantity,
        stockAfter: result.stock,
        type: 'import',
        note: `Phiếu nhập ${reference}`,
        reference,
        actorId: new Types.ObjectId(actorId),
        actorName: actor?.name,
      });
      results.push({ sku: line.sku, stock: result.stock, costPrice });
    }
    return results;
  }

  async listLogs(query: InventoryLogQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 30, 100, 30);
    const filter: Record<string, unknown> = {};
    if (query.productId) filter.productId = new Types.ObjectId(query.productId);
    if (query.sku) filter.sku = query.sku;
    if (
      query.type &&
      (INVENTORY_LOG_TYPES as readonly string[]).includes(query.type)
    )
      filter.type = query.type;
    const [data, total] = await Promise.all([
      this.logs
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.logs.countDocuments(filter).exec(),
    ]);
    return { data, total, page, limit };
  }

  /** Trừ tồn kho khi tạo đơn (nguyên tử, tự hoàn khi thiếu hàng). */
  async reserveForOrder(
    lines: InventoryLine[],
    orderCode: string,
    note = 'Đặt hàng',
  ) {
    await this.stock.decrease(lines);
    await this.record(lines, -1, 'order', orderCode, note);
    void this.checkAfterDecrease(lines);
  }

  /** Hoàn tồn kho khi huỷ đơn / hết hạn thanh toán / nhận lại hàng hoàn / bớt hàng khỏi đơn. */
  async releaseForOrder(
    lines: InventoryLine[],
    orderCode: string,
    type: Extract<InventoryLogType, 'order_cancel' | 'return'>,
    note: string,
  ) {
    await this.stock.increase(lines, true);
    await this.record(lines, 1, type, orderCode, note);
  }

  private async checkAfterDecrease(lines: InventoryLine[]) {
    try {
      const current = await this.stock.stockOf(lines);
      await this.alertLowStock(
        lines.flatMap((line) => {
          const after = current.get(`${line.productId}:${line.sku}`);
          return after === undefined
            ? []
            : [
                {
                  name: line.name,
                  sku: line.sku,
                  before: after + line.quantity,
                  after,
                },
              ];
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Could not check low stock: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  /** Báo nhân viên khi phiên bản vừa xuống tới ngưỡng "sắp hết" (tắt được trong Cài đặt). */
  private async alertLowStock(
    items: { name: string; sku: string; before: number; after: number }[],
  ) {
    const { lowStockAlert, lowStockThreshold } = await this.settings.get();
    if (!lowStockAlert) return;
    for (const item of items) {
      if (!crossedLowStock(item.before, item.after, lowStockThreshold))
        continue;
      const title = item.after > 0 ? 'Sắp hết hàng' : 'Đã hết hàng';
      const body = `${item.name} (${item.sku}) còn ${item.after} sản phẩm.`;
      await this.notifications
        .notifyStaff({
          type: 'system',
          title,
          body,
          link: `/admin/inventory?search=${encodeURIComponent(item.sku)}`,
        })
        .catch(() => undefined);
      void this.notifications
        .emailInventoryStaff((to) => ({
          to,
          subject: `${title}: ${item.sku}`,
          text: body,
          html: emailLayout(title, `<p>${escapeHtml(body)}</p>`),
        }))
        .catch((error: unknown) =>
          this.logger.warn(
            `Không gửi được cảnh báo tồn kho: ${error instanceof Error ? error.message : 'Lỗi gửi email'}`,
          ),
        );
    }
  }

  private async record(
    lines: InventoryLine[],
    sign: 1 | -1,
    type: InventoryLogType,
    orderCode: string,
    note: string,
  ) {
    if (!lines.length) return;
    await this.logs.insertMany(
      lines.map((line) => ({
        productId: new Types.ObjectId(line.productId),
        productName: line.name,
        sku: line.sku,
        change: sign * line.quantity,
        type,
        orderCode,
        note,
        actorName: 'Hệ thống',
      })),
    );
  }
}
