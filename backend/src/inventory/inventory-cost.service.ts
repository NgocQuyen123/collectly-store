import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { weightedAverageCost } from './cost';
import {
  InventoryCost,
  InventoryCostDocument,
} from './schemas/inventory-cost.schema';

/** Giá vốn từng SKU: đặt tay, hoặc tự tính bình quân khi nhập hàng. Chỉ dùng trong trang quản trị / báo cáo. */
@Injectable()
export class InventoryCostService {
  constructor(
    @InjectModel(InventoryCost.name)
    private readonly costs: Model<InventoryCostDocument>,
  ) {}

  /** Giá vốn hiện tại theo SKU (SKU chưa có giá vốn thì không có trong Map). */
  async costsFor(skus: string[]) {
    const unique = [...new Set(skus)];
    if (!unique.length) return new Map<string, number>();
    const rows = await this.costs
      .find({ sku: { $in: unique } }, { sku: 1, costPrice: 1 })
      .lean();
    return new Map(rows.map((row) => [row.sku, row.costPrice]));
  }

  async setCost(
    productId: string,
    sku: string,
    costPrice: number,
    actorName?: string,
  ) {
    if (!isValidObjectId(productId))
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    if (!Number.isSafeInteger(costPrice) || costPrice < 0)
      throw new BadRequestException('Giá vốn phải là số nguyên không âm (VND)');
    await this.costs.updateOne(
      { sku },
      {
        $set: {
          productId: new Types.ObjectId(productId),
          costPrice,
          updatedBy: actorName,
        },
      },
      { upsert: true },
    );
    return { sku, costPrice };
  }

  /** Sau khi nhập `quantity` sản phẩm giá `unitCost` (tồn trước khi nhập = `stockBefore`) → tính lại giá vốn bình quân. */
  async applyReceipt(
    productId: string,
    sku: string,
    stockBefore: number,
    quantity: number,
    unitCost: number,
    actorName?: string,
  ) {
    const current = await this.costs.findOne({ sku }, { costPrice: 1 }).lean();
    const costPrice = weightedAverageCost(
      stockBefore,
      current?.costPrice,
      quantity,
      unitCost,
    );
    await this.setCost(productId, sku, costPrice, actorName);
    return costPrice;
  }
}
