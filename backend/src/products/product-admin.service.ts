import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomBytes } from 'node:crypto';
import { isValidObjectId, Model, PipelineStage, Types } from 'mongoose';
import { CategoriesService } from '../categories/categories.service';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import { StoreSettingsService } from '../settings/store-settings.service';
import {
  AdminProductPageQueryDto,
  type AdminProductSort,
  BulkProductsDto,
} from './dto/admin-product.dto';
import { adjustPrice, copySku, summarizeVariants } from './product-bulk';
import { Product, ProductDocument } from './schemas/product.schema';

const SORTS: Record<AdminProductSort, Record<string, 1 | -1>> = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  name: { name: 1, _id: 1 },
  price_asc: { minPrice: 1, _id: 1 },
  price_desc: { minPrice: -1, _id: -1 },
  stock_asc: { totalStock: 1, _id: 1 },
  bestselling: { soldCount: -1, _id: -1 },
};

export type VariantRow = {
  productId: string;
  name: string;
  slug: string;
  category?: string;
  brand?: string;
  isActive: boolean;
  sku: string;
  color?: string;
  options?: Record<string, unknown>;
  price: number;
  compareAtPrice?: number;
  stock: number;
};

/**
 * Quản lý sản phẩm số lượng lớn cho admin: danh sách phân trang + lọc theo tồn kho/trạng thái,
 * thao tác hàng loạt (ẩn/hiện, nổi bật, đổi danh mục, đổi giá %), nhân bản, dữ liệu cho xuất/nhập Excel.
 */
@Injectable()
export class ProductAdminService {
  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<ProductDocument>,
    private readonly categories: CategoriesService,
    private readonly settings: StoreSettingsService,
  ) {}

  async page(query: AdminProductPageQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, query.limit, 100);
    const { lowStockThreshold: threshold } = await this.settings.get();
    const match = await this.filterOf(query, threshold);
    const [result] = await this.products.aggregate<{
      data: (Product & { _id: Types.ObjectId })[];
      total: { count: number }[];
    }>([
      { $match: match },
      {
        $addFields: {
          minPrice: { $min: '$variants.price' },
          totalStock: { $sum: '$variants.stock' },
        },
      },
      { $sort: SORTS[query.sort ?? 'newest'] },
      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limit },
            ...lookup('categories', 'categoryId', 'category'),
            ...lookup('brands', 'brandId', 'brand'),
          ],
          total: [{ $count: 'count' }],
        },
      },
    ] as PipelineStage[]);
    const counts = await this.counts(threshold);
    return {
      data: (result?.data ?? []).map((product) =>
        this.toRow(product, threshold),
      ),
      total: result?.total[0]?.count ?? 0,
      page,
      limit,
      threshold,
      counts,
    };
  }

  /** Số sản phẩm theo nhóm cho các tab lọc nhanh. */
  private async counts(threshold: number) {
    const [all, active, out, low] = await Promise.all([
      this.products.countDocuments({}).exec(),
      this.products.countDocuments({ isActive: true }).exec(),
      this.products.countDocuments(stockFilter('out', threshold)).exec(),
      this.products.countDocuments(stockFilter('low', threshold)).exec(),
    ]);
    return { all, active, hidden: all - active, out, low };
  }

  async bulk(dto: BulkProductsDto) {
    const ids = dto.ids.map((id) => new Types.ObjectId(id));
    const filter = { _id: { $in: ids } };
    switch (dto.action) {
      case 'show':
      case 'hide': {
        const result = await this.products.updateMany(filter, {
          $set: { isActive: dto.action === 'show' },
        });
        return { updated: result.modifiedCount };
      }
      case 'feature':
      case 'unfeature': {
        const result = await this.products.updateMany(filter, {
          $set: { isFeatured: dto.action === 'feature' },
        });
        return { updated: result.modifiedCount };
      }
      case 'category': {
        const category = await this.categories.findByIdOrNull(
          dto.categoryId ?? '',
        );
        if (!category?.parentId)
          throw new BadRequestException(
            'Hãy chọn danh mục con (sản phẩm không thuộc danh mục cha).',
          );
        const result = await this.products.updateMany(filter, {
          $set: { categoryId: category._id },
        });
        return { updated: result.modifiedCount };
      }
      case 'price':
        return this.adjustPrices(ids, dto.percent ?? 0);
    }
  }

  /**
   * Đổi giá từng phiên bản theo %; giá gốc (gạch ngang) không còn lớn hơn giá mới thì bỏ.
   * Cập nhật theo từng SKU (`variants.$`) để không ghi đè tồn kho đang bị đơn hàng trừ cùng lúc.
   */
  private async adjustPrices(ids: Types.ObjectId[], percent: number) {
    if (!percent) throw new BadRequestException('Phần trăm phải khác 0.');
    const found = await this.products
      .find({ _id: { $in: ids } }, { variants: 1 })
      .lean();
    let updated = 0;
    for (const product of found) {
      let changed = false;
      for (const variant of product.variants) {
        const price = adjustPrice(variant.price, percent);
        const dropCompare =
          variant.compareAtPrice !== undefined &&
          variant.compareAtPrice !== null &&
          variant.compareAtPrice <= price;
        const result = await this.products.updateOne(
          { _id: product._id, 'variants.sku': variant.sku },
          {
            $set: { 'variants.$.price': price },
            ...(dropCompare
              ? { $unset: { 'variants.$.compareAtPrice': '' } }
              : {}),
          },
        );
        changed ||= result.modifiedCount > 0;
      }
      if (changed) updated += 1;
    }
    return { updated };
  }

  /** Nhân bản: bản sao đang ẩn, tồn kho 0, slug/SKU mới để sửa rồi mới mở bán. */
  async duplicate(id: string) {
    if (!isValidObjectId(id))
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    const source = await this.products.findById(id).lean();
    if (!source) throw new NotFoundException('Không tìm thấy sản phẩm');
    const candidates = source.variants.map((variant) => `${variant.sku}-COPY`);
    const taken = new Set(
      (
        await this.products
          .find(
            {
              'variants.sku': {
                $regex: `^(${candidates.map(escapeRegex).join('|')})\\d*$`,
              },
            },
            { variants: 1 },
          )
          .lean()
      ).flatMap((product) => product.variants.map((variant) => variant.sku)),
    );
    const variants = source.variants.map((variant) => {
      const sku = copySku(variant.sku, taken);
      taken.add(sku);
      return { ...variant, sku, stock: 0 };
    });
    const suffix = randomBytes(3).toString('hex');
    const copy = await this.products.create({
      name: `${source.name} (bản sao)`,
      slug: `${source.slug}-ban-sao-${suffix}`,
      categoryId: source.categoryId,
      brandId: source.brandId,
      description: source.description,
      coverImage: source.coverImage,
      specs: source.specs,
      weight: source.weight,
      length: source.length,
      width: source.width,
      height: source.height,
      isActive: false,
      isFeatured: false,
      variants,
    });
    return { _id: copy._id, name: copy.name };
  }

  /** Mọi phiên bản (một dòng / SKU) theo bộ lọc, cho file Excel xuất ra. */
  async variantRows(query: AdminProductPageQueryDto): Promise<VariantRow[]> {
    const { lowStockThreshold } = await this.settings.get();
    return this.products.aggregate<VariantRow>([
      { $match: await this.filterOf(query, lowStockThreshold) },
      ...lookup('categories', 'categoryId', 'category'),
      ...lookup('brands', 'brandId', 'brand'),
      { $sort: { name: 1, _id: 1 } },
      { $unwind: '$variants' },
      {
        $project: {
          _id: 0,
          productId: { $toString: '$_id' },
          name: 1,
          slug: 1,
          category: '$category.name',
          brand: '$brand.name',
          isActive: 1,
          sku: '$variants.sku',
          color: '$variants.color.name',
          options: '$variants.options',
          price: '$variants.price',
          compareAtPrice: '$variants.compareAtPrice',
          stock: '$variants.stock',
        },
      },
    ] as PipelineStage[]);
  }

  /** Tìm phiên bản đang bán theo tên sản phẩm / SKU (chọn hàng khi tạo đơn thủ công). */
  async searchVariants(term: string, limit = 30) {
    const search = term.trim();
    if (search.length < 2) return [];
    const expression = new RegExp(escapeRegex(search), 'i');
    const found = await this.products
      .find(
        {
          isActive: true,
          $or: [{ name: expression }, { 'variants.sku': expression }],
        },
        { name: 1, variants: 1 },
      )
      .sort({ soldCount: -1, _id: -1 })
      .limit(limit)
      .lean();
    // Khớp tên → mọi phiên bản; chỉ khớp SKU → chỉ các phiên bản có SKU đó.
    return found
      .flatMap((product) =>
        (expression.test(product.name)
          ? product.variants
          : product.variants.filter((variant) => expression.test(variant.sku))
        ).map((variant) => ({
          productId: product._id.toString(),
          name: product.name,
          sku: variant.sku,
          color: variant.color?.name,
          options: variant.options,
          price: variant.price,
          stock: variant.stock,
          image: variant.color?.images?.[0]?.url,
        })),
      )
      .slice(0, limit);
  }

  /** Phiên bản theo SKU (nhập Excel): id sản phẩm, tên, tồn kho, giá hiện tại. */
  async findVariantsBySku(skus: string[]) {
    const found = await this.products
      .find({ 'variants.sku': { $in: skus } }, { name: 1, variants: 1 })
      .lean();
    const bySku = new Map<
      string,
      {
        productId: string;
        name: string;
        stock: number;
        price: number;
        compareAtPrice?: number;
      }
    >();
    for (const product of found)
      for (const variant of product.variants)
        bySku.set(variant.sku, {
          productId: product._id.toString(),
          name: product.name,
          stock: variant.stock,
          price: variant.price,
          compareAtPrice: variant.compareAtPrice,
        });
    return bySku;
  }

  /** Cập nhật giá một SKU (nhập Excel). `compareAtPrice` = null → bỏ giá gạch ngang. */
  async setVariantPrice(
    sku: string,
    price: number | undefined,
    compareAtPrice: number | null | undefined,
  ) {
    const set: Record<string, number> = {};
    const unset: Record<string, ''> = {};
    if (price !== undefined) set['variants.$.price'] = price;
    if (compareAtPrice === null) unset['variants.$.compareAtPrice'] = '';
    else if (compareAtPrice !== undefined)
      set['variants.$.compareAtPrice'] = compareAtPrice;
    if (!Object.keys(set).length && !Object.keys(unset).length) return false;
    const result = await this.products.updateOne(
      { 'variants.sku': sku },
      {
        ...(Object.keys(set).length ? { $set: set } : {}),
        ...(Object.keys(unset).length ? { $unset: unset } : {}),
      },
    );
    return result.modifiedCount > 0;
  }

  private async filterOf(query: AdminProductPageQueryDto, threshold: number) {
    const match: Record<string, unknown> = {};
    const search = query.search?.trim();
    if (search) {
      const expression = new RegExp(escapeRegex(search), 'i');
      match.$or = [{ name: expression }, { 'variants.sku': expression }];
    }
    if (query.categoryId) {
      const ids = await this.categories.findDescendantIds(query.categoryId);
      match.categoryId = { $in: ids.map((id) => new Types.ObjectId(id)) };
    }
    if (query.brandId) match.brandId = new Types.ObjectId(query.brandId);
    if (query.status) match.isActive = query.status === 'active';
    if (query.featured) match.isFeatured = true;
    if (query.stock) Object.assign(match, stockFilter(query.stock, threshold));
    return match;
  }

  private toRow(
    product: Product & {
      _id: Types.ObjectId;
      category?: { name: string };
      brand?: { name: string };
    },
    threshold: number,
  ) {
    const variant = product.variants[0];
    return {
      _id: product._id,
      name: product.name,
      slug: product.slug,
      image: product.coverImage || variant?.color?.images?.[0]?.url,
      category: product.category?.name,
      brand: product.brand?.name,
      isActive: product.isActive,
      isFeatured: product.isFeatured,
      soldCount: product.soldCount,
      createdAt: product.createdAt,
      ...summarizeVariants(product.variants, threshold),
    };
  }
}

function stockFilter(kind: 'out' | 'low', threshold: number) {
  return kind === 'out'
    ? { variants: { $not: { $elemMatch: { stock: { $gt: 0 } } } } }
    : { variants: { $elemMatch: { stock: { $gt: 0, $lte: threshold } } } };
}

function lookup(from: string, localField: string, as: string) {
  return [
    { $lookup: { from, localField, foreignField: '_id', as } },
    { $unwind: { path: `$${as}`, preserveNullAndEmptyArrays: true } },
  ];
}
