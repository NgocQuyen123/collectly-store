import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { BrandsService } from '../brands/brands.service';
import { CategoriesService } from '../categories/categories.service';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { escapeRegex } from '../common/query/pagination';
import { AdminProductsQueryDto } from './dto/list-products-query.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductVariantDto } from './dto/product-variant.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';
import 'multer';

const PRODUCT_IMAGE_FOLDER = 'collectly-store/products';
export const PRODUCT_POPULATE = [
  { path: 'categoryId', select: 'name slug parentId' },
  { path: 'brandId', select: 'name slug logo' },
];

type MongoWriteError = {
  code?: number;
  message?: string;
  keyPattern?: Record<string, unknown>;
  errInfo?: { details?: unknown };
};

/**
 * Quản lý sản phẩm phía admin (UC23): tạo, sửa, ẩn/hiện; tra cứu cho module khác.
 * Danh sách/tìm kiếm phía khách → `ProductCatalogService`; tồn kho → `ProductStockService`;
 * xoá (cần biết sản phẩm đã có trong đơn chưa) → module catalog.
 */
@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<ProductDocument>,
    private readonly categories: CategoriesService,
    private readonly brands: BrandsService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  uploadImage(file?: Express.Multer.File) {
    return this.cloudinary.uploadImage(file, PRODUCT_IMAGE_FOLDER);
  }

  async uploadImages(
    files?: Express.Multer.File[],
  ): Promise<{ urls: string[] }> {
    if (!files || files.length === 0) {
      throw new BadRequestException(
        'Vui lòng chọn ít nhất một file ảnh để tải lên',
      );
    }
    files.forEach((file) => this.cloudinary.validateImageFile(file));
    const results = await Promise.all(
      files.map((file) => this.uploadImage(file)),
    );
    return { urls: results.map((result) => result.url) };
  }

  findForAdmin(params: AdminProductsQueryDto) {
    const filter: Record<string, unknown> = {};
    if (params.categoryId)
      filter.categoryId = new Types.ObjectId(params.categoryId);
    const keyword = params.search?.trim();
    if (keyword) filter.name = { $regex: escapeRegex(keyword), $options: 'i' };
    return this.products
      .find(filter)
      .populate(PRODUCT_POPULATE)
      .sort({ createdAt: -1 })
      .lean();
  }

  /** Chi tiết cho admin (kể cả sản phẩm đang ẩn). */
  async findOne(id: string) {
    if (!isValidObjectId(id))
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    const product = await this.products
      .findById(id)
      .populate(PRODUCT_POPULATE)
      .lean();
    if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
    return product;
  }

  /** Dùng cho module khác (orders): các sản phẩm đang bán theo danh sách ID. */
  findActiveByIds(ids: string[]) {
    return this.products
      .find({
        _id: {
          $in: ids.filter(isValidObjectId).map((id) => new Types.ObjectId(id)),
        },
        isActive: true,
      })
      .lean();
  }

  /** Bao gồm cả sản phẩm ẩn và sản phẩm thuộc danh mục con. */
  async findIdsInCategory(categoryId: string) {
    const categories = await this.categories.findAll();
    const categoryIds = [
      categoryId,
      ...categories
        .filter((category) => category.parentId?.toString() === categoryId)
        .map((category) => category._id),
    ];
    const rows = await this.products
      .find({ categoryId: { $in: categoryIds } })
      .select('_id')
      .lean();
    return rows.map((row) => row._id);
  }

  /** Dùng cho kệ trang Cửa Hàng: sản phẩm đang bán thuộc các danh mục, mới nhất trước. */
  findActiveInCategories(
    categoryIds: string[],
    limit: number,
    options: { featuredOnly?: boolean } = {},
  ) {
    return this.products
      .find({
        categoryId: {
          $in: categoryIds
            .filter(isValidObjectId)
            .map((id) => new Types.ObjectId(id)),
        },
        isActive: true,
        ...(options.featuredOnly ? { isFeatured: true } : {}),
      })
      .sort({ createdAt: -1, _id: -1 })
      .limit(limit)
      .lean();
  }

  /** Dùng cho giỏ hàng/yêu thích: lấy cả sản phẩm đã ẩn để đánh dấu "ngừng bán". */
  findByIds(ids: string[]) {
    return this.products
      .find({
        _id: {
          $in: ids.filter(isValidObjectId).map((id) => new Types.ObjectId(id)),
        },
      })
      .populate(PRODUCT_POPULATE)
      .lean();
  }

  countByCategory(categoryId: string) {
    return this.products
      .countDocuments({ categoryId: new Types.ObjectId(categoryId) })
      .exec();
  }

  countByBrand(brandId: string) {
    return this.products
      .countDocuments({ brandId: new Types.ObjectId(brandId) })
      .exec();
  }

  async hide(id: string) {
    await this.products
      .updateOne({ _id: id }, { $set: { isActive: false } })
      .exec();
  }

  async delete(id: string) {
    const deleted = await this.products.findByIdAndDelete(id).lean();
    if (!deleted) throw new NotFoundException('Không tìm thấy sản phẩm');
  }

  async create(dto: CreateProductDto) {
    await this.validateCategory(dto.categoryId);
    await this.validateBrand(dto.brandId);
    const slug = dto.slug.trim().toLowerCase();
    if (await this.products.exists({ slug }))
      throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
    await this.validateVariants(dto.variants);
    try {
      const created = await this.products.create({
        ...dto,
        coverImage: dto.coverImage?.trim() || undefined,
        slug,
        categoryId: new Types.ObjectId(dto.categoryId),
        brandId: dto.brandId ? new Types.ObjectId(dto.brandId) : undefined,
      });
      return await this.findOne(created._id.toString());
    } catch (error) {
      this.handleMongoError(error);
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    if (!isValidObjectId(id))
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    if (!(await this.products.exists({ _id: id })))
      throw new NotFoundException('Không tìm thấy sản phẩm');
    if (dto.categoryId) await this.validateCategory(dto.categoryId);
    if (dto.brandId) await this.validateBrand(dto.brandId);

    const set: Record<string, unknown> = { ...dto, updatedAt: new Date() };
    const unset: Record<string, 1> = {};
    if (dto.slug !== undefined) {
      const slug = dto.slug.trim().toLowerCase();
      set.slug = slug;
      if (await this.products.exists({ slug, _id: { $ne: id } }))
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
    }
    if (dto.variants !== undefined)
      await this.validateVariants(dto.variants, id);
    if (dto.categoryId) set.categoryId = new Types.ObjectId(dto.categoryId);
    if (dto.brandId) set.brandId = new Types.ObjectId(dto.brandId);
    if (dto.brandId === null) {
      delete set.brandId;
      unset.brandId = 1;
    }
    if (dto.coverImage !== undefined && !dto.coverImage.trim()) {
      delete set.coverImage;
      unset.coverImage = 1;
    }
    try {
      const updated = await this.products
        .findByIdAndUpdate(
          id,
          {
            $set: set,
            ...(Object.keys(unset).length ? { $unset: unset } : {}),
          },
          {
            new: true,
            runValidators: true,
          },
        )
        .populate(PRODUCT_POPULATE)
        .lean();
      if (!updated) throw new NotFoundException('Không tìm thấy sản phẩm');
      return updated;
    } catch (error) {
      this.handleMongoError(error);
    }
  }

  private async validateCategory(categoryId: string) {
    const category = await this.categories.findByIdOrNull(categoryId);
    if (!category) throw new BadRequestException('Danh mục không tồn tại');
    if (!category.parentId) {
      throw new BadRequestException(
        'Sản phẩm chỉ được thuộc danh mục con, không được chọn danh mục cha',
      );
    }
  }

  private async validateBrand(brandId?: string | null) {
    if (!brandId) return;
    if (!(await this.brands.findByIdOrNull(brandId)))
      throw new BadRequestException('Thương hiệu không tồn tại');
  }

  private async validateVariants(
    variants: ProductVariantDto[],
    excludeProductId?: string,
  ) {
    if (!variants?.length)
      throw new BadRequestException('Sản phẩm cần ít nhất một phiên bản');
    const skus = new Set<string>();
    for (const variant of variants) {
      const sku = variant.sku?.trim();
      if (!sku) throw new BadRequestException('Mã SKU không được để trống');
      if (skus.has(sku))
        throw new BadRequestException(
          `Mã SKU "${sku}" bị trùng lặp trong cùng sản phẩm`,
        );
      skus.add(sku);
    }
    const filter: Record<string, unknown> = {
      'variants.sku': { $in: [...skus] },
    };
    if (excludeProductId) filter._id = { $ne: excludeProductId };
    const conflict = await this.products.findOne(filter).lean();
    if (conflict) {
      const existing = new Set(conflict.variants.map((variant) => variant.sku));
      const duplicated = [...skus].find((sku) => existing.has(sku));
      throw new ConflictException(
        `Mã SKU "${duplicated}" đã tồn tại trong hệ thống`,
      );
    }
  }

  private handleMongoError(raw: unknown): never {
    const error = raw as MongoWriteError | undefined;
    if (error?.code === 11000) {
      if (error.keyPattern?.slug || error.message?.includes('slug'))
        throw new ConflictException('Slug sản phẩm đã tồn tại');
      if (error.keyPattern?.['variants.sku'] || error.message?.includes('sku'))
        throw new ConflictException('Mã SKU đã tồn tại trong hệ thống');
      throw new ConflictException('Dữ liệu sản phẩm bị trùng lặp');
    }
    if (error?.code === 121) {
      const details = error?.errInfo?.details
        ? JSON.stringify(error.errInfo.details)
        : error?.message;
      throw new BadRequestException(
        `Dữ liệu không khớp schema database (code 121): ${details}`,
      );
    }
    throw raw;
  }
}
