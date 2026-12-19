import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import {
  escapeRegex,
  parseDate,
  parsePagination,
} from '../common/query/pagination';
import { InventoryService } from '../inventory/inventory.service';
import { ProductsService } from '../products/products.service';
import { UsersService } from '../users/users.service';
import { CreateReceiptDto, ReceiptsQueryDto } from './dto/purchasing.dto';
import { buildReceiptLines, nextReceiptCode } from './receipt-lines';
import {
  StockReceipt,
  StockReceiptDocument,
} from './schemas/stock-receipt.schema';
import { SuppliersService } from './suppliers.service';

const CODE_RETRIES = 5;

/** Phiếu nhập kho (nhập hàng từ nhà cung cấp): cộng tồn kho, tính lại giá vốn bình quân. */
@Injectable()
export class StockReceiptsService {
  private readonly logger = new Logger(StockReceiptsService.name);

  constructor(
    @InjectModel(StockReceipt.name)
    private readonly receipts: Model<StockReceiptDocument>,
    private readonly suppliers: SuppliersService,
    private readonly products: ProductsService,
    private readonly inventory: InventoryService,
    private readonly users: UsersService,
  ) {}

  async list(query: ReceiptsQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 100, 20);
    const filter: Record<string, unknown> = {};
    if (query.supplierId)
      filter.supplierId = new Types.ObjectId(query.supplierId);
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { code: expression },
        { supplierName: expression },
        { 'items.sku': expression },
        { 'items.name': expression },
      ];
    }
    const from = parseDate(query.from);
    const to = parseDate(query.to);
    if (from || to)
      filter.receivedAt = {
        ...(from ? { $gte: from } : {}),
        ...(to ? { $lte: new Date(to.getTime() + 86_399_999) } : {}),
      };
    const [data, total, sums] = await Promise.all([
      this.receipts
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.receipts.countDocuments(filter).exec(),
      this.receipts.aggregate<{ totalCost: number; totalQuantity: number }>([
        { $match: { ...filter, status: 'completed' } },
        {
          $group: {
            _id: null,
            totalCost: { $sum: '$totalCost' },
            totalQuantity: { $sum: '$totalQuantity' },
          },
        },
      ]),
    ]);
    return {
      data,
      total,
      page,
      limit,
      totalCost: sums[0]?.totalCost ?? 0,
      totalQuantity: sums[0]?.totalQuantity ?? 0,
    };
  }

  async detail(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy phiếu nhập');
    const receipt = await this.receipts.findById(id).lean();
    if (!receipt) throw new NotFoundException('Không tìm thấy phiếu nhập');
    return receipt;
  }

  /**
   * Tạo phiếu: kiểm SKU trước, giữ mã phiếu (trạng thái "đang nhập"), cộng kho từng dòng rồi đánh dấu hoàn tất.
   * Lỗi khi đang cộng kho → phiếu "lỗi" kèm lý do (các dòng trước đó đã vào kho, xem nhật ký kho).
   */
  async create(dto: CreateReceiptDto, actorId: string) {
    const supplier = dto.supplierId
      ? await this.suppliers.findById(dto.supplierId)
      : null;
    if (supplier && !supplier.isActive)
      throw new ConflictException('Nhà cung cấp đã ngừng giao dịch.');
    const products = await this.products.findByIds(
      dto.items.map((item) => item.productId),
    );
    const lines = buildReceiptLines(dto.items, products);
    const actor = await this.users.findAccessById(actorId);
    const receipt = await this.reserveCode({
      supplierId: supplier?._id,
      supplierName: supplier?.name,
      items: lines.items.map((item) => ({
        ...item,
        productId: new Types.ObjectId(item.productId),
      })),
      totalQuantity: lines.totalQuantity,
      totalCost: lines.totalCost,
      note: dto.note?.trim() || undefined,
      receivedAt: dto.receivedAt ? new Date(dto.receivedAt) : new Date(),
      status: 'processing',
      createdById: new Types.ObjectId(actorId),
      createdByName: actor?.name,
    });

    try {
      await this.inventory.receive(lines.items, receipt.code, actorId);
    } catch (error) {
      const reason =
        error instanceof Error ? error.message : 'Lỗi không xác định';
      this.logger.warn(`Receipt ${receipt.code} failed: ${reason}`);
      await this.receipts.updateOne(
        { _id: receipt._id },
        { $set: { status: 'failed', failureReason: reason } },
      );
      throw new ConflictException(
        `Nhập kho phiếu ${receipt.code} bị lỗi: ${reason}. Kiểm tra nhật ký kho trước khi nhập lại.`,
      );
    }
    return this.receipts
      .findByIdAndUpdate(
        receipt._id,
        { $set: { status: 'completed' } },
        { new: true },
      )
      .lean();
  }

  /** Lưu phiếu với mã kế tiếp; trùng mã (hai người tạo cùng lúc) thì thử mã sau. */
  private async reserveCode(data: Omit<StockReceipt, 'code'>) {
    for (let attempt = 0; attempt < CODE_RETRIES; attempt += 1) {
      const last = await this.receipts
        .findOne({}, { code: 1 })
        .sort({ code: -1 })
        .lean();
      try {
        return await this.receipts.create({
          ...data,
          code: nextReceiptCode(last?.code),
        });
      } catch (error) {
        if (!isDuplicateKey(error)) throw error;
      }
    }
    throw new ConflictException('Không cấp được mã phiếu nhập, thử lại sau.');
  }
}
