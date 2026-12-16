import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { parsePagination } from '../common/query/pagination';
import {
  ProductStockService,
  type StockLine,
} from '../products/product-stock.service';
import { UsersService } from '../users/users.service';
import {
  AdjustStockDto,
  InventoryLogQueryDto,
  InventoryQueryDto,
} from './dto/inventory.dto';
import {
  INVENTORY_LOG_TYPES,
  InventoryLog,
  InventoryLogDocument,
  type InventoryLogType,
} from './schemas/inventory-log.schema';

export type InventoryLine = StockLine & { name: string };

/**
 * Cổng duy nhất thay đổi tồn kho: trừ/hoàn khi đặt/huỷ đơn, nhập hàng, điều chỉnh.
 * Mỗi thay đổi đều ghi `inventory_logs` để đối chiếu.
 */
@Injectable()
export class InventoryService {
  constructor(
    @InjectModel(InventoryLog.name)
    private readonly logs: Model<InventoryLogDocument>,
    private readonly stock: ProductStockService,
    private readonly config: ConfigService,
    private readonly users: UsersService,
  ) {}

  get lowStockThreshold() {
    const value = Number(this.config.get<string>('LOW_STOCK_THRESHOLD') || 5);
    return Number.isInteger(value) && value >= 0 ? value : 5;
  }

  overview(query: InventoryQueryDto) {
    return this.stock.overview({
      search: query.search,
      lowOnly: query.lowOnly === 'true',
      threshold: this.lowStockThreshold,
      page: query.page,
    });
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
    return result;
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
  async reserveForOrder(lines: InventoryLine[], orderCode: string) {
    await this.stock.decrease(lines);
    await this.record(lines, -1, 'order', orderCode, 'Đặt hàng');
  }

  /** Hoàn tồn kho khi huỷ đơn / hết hạn thanh toán / nhận lại hàng hoàn. */
  async releaseForOrder(
    lines: InventoryLine[],
    orderCode: string,
    type: Extract<InventoryLogType, 'order_cancel' | 'return'>,
    note: string,
  ) {
    await this.stock.increase(lines, true);
    await this.record(lines, 1, type, orderCode, note);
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
