import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import { Product, ProductDocument } from './schemas/product.schema';

export type StockLine = { productId: string; sku: string; quantity: number };

/**
 * Tồn kho, lượt bán, điểm đánh giá của sản phẩm. Mọi thay đổi tồn kho là update có điều kiện (nguyên tử)
 * để không bán vượt tồn kho khi nhiều đơn đặt cùng lúc.
 */
@Injectable()
export class ProductStockService {
  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<ProductDocument>,
  ) {}

  /**
   * Trừ tồn kho cho cả đơn. Một dòng thiếu hàng → hoàn lại các dòng đã trừ rồi báo 409 (UC14 7a).
   */
  async decrease(lines: StockLine[]) {
    const done: StockLine[] = [];
    for (const line of lines) {
      const result = await this.products.updateOne(
        {
          _id: new Types.ObjectId(line.productId),
          isActive: true,
          variants: {
            $elemMatch: { sku: line.sku, stock: { $gte: line.quantity } },
          },
        },
        {
          $inc: {
            'variants.$.stock': -line.quantity,
            soldCount: line.quantity,
          },
        },
      );
      if (result.modifiedCount !== 1) {
        await this.increase(done, true);
        throw new ConflictException(`Sản phẩm ${line.sku} không đủ tồn kho.`);
      }
      done.push(line);
    }
  }

  /** Cộng lại tồn kho (huỷ đơn, hoàn hàng). `revertSold` = trừ lại lượt bán. */
  async increase(lines: StockLine[], revertSold: boolean) {
    for (const line of lines) {
      await this.products.updateOne(
        { _id: new Types.ObjectId(line.productId), 'variants.sku': line.sku },
        {
          $inc: {
            'variants.$.stock': line.quantity,
            ...(revertSold ? { soldCount: -line.quantity } : {}),
          },
        },
      );
    }
  }

  /** Tồn kho hiện tại theo `productId:sku` (dùng để biết biến thể nào vừa xuống dưới ngưỡng). */
  async stockOf(lines: { productId: string; sku: string }[]) {
    const ids = [...new Set(lines.map((line) => line.productId))].filter((id) =>
      isValidObjectId(id),
    );
    const found = await this.products
      .find({ _id: { $in: ids } }, { variants: 1 })
      .lean();
    const stock = new Map<string, number>();
    for (const product of found)
      for (const variant of product.variants)
        stock.set(`${product._id.toString()}:${variant.sku}`, variant.stock);
    return stock;
  }

  /** Nhập hàng / điều chỉnh tồn kho; từ chối nếu kết quả âm (UC26 2a). Trả tồn kho mới. */
  async adjust(productId: string, sku: string, delta: number) {
    if (!isValidObjectId(productId))
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    const condition = delta < 0 ? { sku, stock: { $gte: -delta } } : { sku };
    const updated = await this.products
      .findOneAndUpdate(
        { _id: productId, variants: { $elemMatch: condition } },
        { $inc: { 'variants.$.stock': delta } },
        { new: true, projection: { name: 1, variants: 1 } },
      )
      .lean();
    if (!updated) {
      const exists = await this.products.exists({
        _id: productId,
        'variants.sku': sku,
      });
      if (!exists)
        throw new NotFoundException('Không tìm thấy phiên bản sản phẩm');
      throw new BadRequestException(
        'Điều chỉnh làm tồn kho âm, thao tác bị từ chối.',
      );
    }
    const variant = updated.variants.find((item) => item.sku === sku);
    return { productName: updated.name, stock: variant?.stock ?? 0 };
  }

  /** Danh sách tồn kho từng biến thể, đánh dấu sắp hết (UC26). */
  async overview(params: {
    search?: string;
    lowOnly?: boolean;
    threshold: number;
    page?: string;
  }) {
    const { page, limit, skip } = parsePagination(params.page, 30, 100, 30);
    const match: Record<string, unknown> = {};
    const search = params.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      match.$or = [{ name: expression }, { 'variants.sku': expression }];
    }
    const pipeline = [
      { $match: match },
      { $unwind: '$variants' },
      ...(params.lowOnly
        ? [{ $match: { 'variants.stock': { $lte: params.threshold } } }]
        : []),
      {
        $project: {
          productId: '$_id',
          name: 1,
          isActive: 1,
          sku: '$variants.sku',
          color: '$variants.color.name',
          options: '$variants.options',
          price: '$variants.price',
          stock: '$variants.stock',
          image: { $arrayElemAt: ['$variants.color.images.url', 0] },
        },
      },
      { $sort: { stock: 1 as const, name: 1 as const } },
      {
        $facet: {
          data: [{ $skip: skip }, { $limit: limit }],
          total: [{ $count: 'count' }],
        },
      },
    ];
    const [result] = await this.products.aggregate<{
      data: unknown[];
      total: { count: number }[];
    }>(pipeline);
    return {
      data: result?.data ?? [],
      total: result?.total[0]?.count ?? 0,
      page,
      limit,
      threshold: params.threshold,
    };
  }

  /** Số biến thể tồn kho ≤ ngưỡng (khớp tổng của danh sách tồn kho lọc "sắp hết"). */
  async countLowStock(threshold: number) {
    const [row] = await this.products.aggregate<{ count: number }>([
      { $unwind: '$variants' },
      { $match: { 'variants.stock': { $lte: threshold } } },
      { $count: 'count' },
    ]);
    return row?.count ?? 0;
  }

  /** Biến thể sắp hết hàng cho dashboard (UC22). */
  lowStock(threshold: number, limit = 10) {
    return this.products.aggregate<{
      name: string;
      sku: string;
      stock: number;
      productId: string;
    }>([
      { $match: { isActive: true } },
      { $unwind: '$variants' },
      { $match: { 'variants.stock': { $lte: threshold } } },
      {
        $project: {
          _id: 0,
          productId: '$_id',
          name: 1,
          sku: '$variants.sku',
          stock: '$variants.stock',
        },
      },
      { $sort: { stock: 1 } },
      { $limit: limit },
    ]);
  }

  /** Toàn bộ tồn kho cho báo cáo xuất file (UC40). */
  allStock() {
    return this.products.aggregate<{
      name: string;
      sku: string;
      stock: number;
      price: number;
      isActive: boolean;
    }>([
      { $unwind: '$variants' },
      {
        $project: {
          _id: 0,
          name: 1,
          isActive: 1,
          sku: '$variants.sku',
          stock: '$variants.stock',
          price: '$variants.price',
        },
      },
      { $sort: { name: 1 } },
    ]);
  }

  /** Cập nhật điểm trung bình sau khi đánh giá thay đổi (UC18, UC35). */
  async updateRating(
    productId: string,
    ratingAvg: number,
    ratingCount: number,
  ) {
    await this.products
      .updateOne(
        { _id: productId },
        { $set: { ratingAvg: Math.round(ratingAvg * 10) / 10, ratingCount } },
      )
      .exec();
  }
}
