import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, PipelineStage, Types } from 'mongoose';
import { CategoriesService } from '../categories/categories.service';
import { escapeRegex, parsePagination } from '../common/query/pagination';
import { ListProductsQueryDto } from './dto/list-products-query.dto';
import { PRODUCT_POPULATE } from './products.service';
import { Product, ProductDocument } from './schemas/product.schema';

const SORT_STAGES: Record<
  string,
  Record<string, 1 | -1 | { $meta: 'textScore' }>
> = {
  newest: { createdAt: -1, _id: -1 },
  price_asc: { minPrice: 1, _id: 1 },
  price_desc: { minPrice: -1, _id: -1 },
  bestselling: { soldCount: -1, _id: -1 },
  rating: { ratingAvg: -1, ratingCount: -1, _id: -1 },
};

/** Duyệt, tìm kiếm, lọc, sắp xếp sản phẩm phía khách (UC08–UC11). */
@Injectable()
export class ProductCatalogService {
  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<ProductDocument>,
    private readonly categories: CategoriesService,
  ) {}

  async list(query: ListProductsQueryDto) {
    const { page, limit, skip } = parsePagination(
      query.page,
      query.limit,
      48,
      12,
    );
    const match = await this.buildFilter(query);
    const keyword = query.q?.trim();
    const sortKey = query.sort ?? (keyword ? 'relevance' : 'newest');
    const sort =
      sortKey === 'relevance' && keyword
        ? { score: { $meta: 'textScore' as const }, _id: -1 as const }
        : (SORT_STAGES[sortKey] ?? SORT_STAGES.newest);

    const pipeline: PipelineStage[] = [
      { $match: match },
      {
        $addFields: {
          minPrice: { $min: '$variants.price' },
          ...(keyword ? { score: { $meta: 'textScore' } } : {}),
        },
      },
      { $sort: sort },
      {
        $facet: {
          data: [{ $skip: skip }, { $limit: limit }],
          total: [{ $count: 'count' }],
        },
      },
    ];
    const [result] = await this.products.aggregate<{
      data: Product[];
      total: { count: number }[];
    }>(pipeline);
    const data = await this.products.populate(
      result?.data ?? [],
      PRODUCT_POPULATE,
    );
    return { data, total: result?.total[0]?.count ?? 0, page, limit };
  }

  /** Gợi ý khi đang gõ (UC09 bước 2): khớp tiền tố/chuỗi con trong tên. */
  suggest(keyword?: string) {
    const text = keyword?.trim();
    if (!text) return Promise.resolve([]);
    return this.products
      .find(
        { isActive: true, name: { $regex: escapeRegex(text), $options: 'i' } },
        {
          name: 1,
          slug: 1,
          'variants.price': 1,
          'variants.color.images': { $slice: 1 },
        },
      )
      .sort({ soldCount: -1 })
      .limit(6)
      .lean();
  }

  /** Giá trị cho bộ lọc: màu, dung lượng, RAM, khoảng giá. */
  async facets() {
    const [colors, storages, rams, range] = await Promise.all([
      this.products.distinct('variants.color.name', { isActive: true }),
      this.products.distinct('variants.options.storage', { isActive: true }),
      this.products.distinct('variants.options.ram', { isActive: true }),
      this.products.aggregate<{ min: number; max: number }>([
        { $match: { isActive: true } },
        { $unwind: '$variants' },
        {
          $group: {
            _id: null,
            min: { $min: '$variants.price' },
            max: { $max: '$variants.price' },
          },
        },
      ]),
    ]);
    const clean = (values: unknown[]) =>
      values
        .filter(
          (value): value is string => typeof value === 'string' && !!value,
        )
        .sort();
    return {
      colors: clean(colors),
      storages: clean(storages),
      rams: clean(rams),
      minPrice: range[0]?.min ?? 0,
      maxPrice: range[0]?.max ?? 0,
    };
  }

  /** Chi tiết sản phẩm đang hiển thị (UC11), nhận ID hoặc slug. */
  async findVisible(idOrSlug: string) {
    const filter = isValidObjectId(idOrSlug)
      ? { _id: idOrSlug }
      : { slug: idOrSlug.toLowerCase() };
    const product = await this.products
      .findOne({ ...filter, isActive: true })
      .populate(PRODUCT_POPULATE)
      .lean();
    if (!product)
      throw new NotFoundException(
        'Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng bán',
      );
    return product;
  }

  /** Lượt xem tăng 1 (hậu điều kiện UC11). */
  async recordView(id: string) {
    if (!isValidObjectId(id)) return { ok: false };
    await this.products
      .updateOne({ _id: id, isActive: true }, { $inc: { viewCount: 1 } })
      .exec();
    return { ok: true };
  }

  async related(id: string, limit = 4) {
    const product = await this.findVisible(id);
    const categoryId =
      typeof product.categoryId === 'object' &&
      product.categoryId &&
      '_id' in product.categoryId
        ? (product.categoryId as { _id: Types.ObjectId })._id
        : product.categoryId;
    return this.products
      .find({ _id: { $ne: product._id }, isActive: true, categoryId })
      .populate(PRODUCT_POPULATE)
      .sort({ soldCount: -1 })
      .limit(limit)
      .lean();
  }

  private async buildFilter(query: ListProductsQueryDto) {
    const match: Record<string, unknown> = { isActive: true };
    const keyword = query.q?.trim();
    if (keyword) match.$text = { $search: keyword };
    if (query.category) {
      const ids = await this.categories.findDescendantIds(query.category);
      match.categoryId = { $in: ids.map((id) => new Types.ObjectId(id)) };
    }
    if (query.brand) match.brandId = new Types.ObjectId(query.brand);
    if (query.minRating) match.ratingAvg = { $gte: Number(query.minRating) };

    const variant: Record<string, unknown> = {};
    const price: Record<string, number> = {};
    if (query.minPrice) price.$gte = Number(query.minPrice);
    if (query.maxPrice) price.$lte = Number(query.maxPrice);
    if (Object.keys(price).length) variant.price = price;
    if (query.color) variant['color.name'] = query.color;
    if (query.storage) variant['options.storage'] = query.storage;
    if (query.ram) variant['options.ram'] = query.ram;
    if (Object.keys(variant).length) match.variants = { $elemMatch: variant };
    return match;
  }
}
