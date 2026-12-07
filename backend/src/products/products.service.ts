import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { CategoriesService } from '../categories/categories.service';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductVariantDto } from './dto/product-variant.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';
import 'multer';

const PRODUCT_IMAGE_FOLDER = 'collectly-store/products';

type MongoWriteError = {
  code?: number;
  message?: string;
  keyPattern?: Record<string, unknown>;
  errInfo?: { details?: unknown };
};

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name)
    private readonly products: Model<ProductDocument>,
    private readonly categories: CategoriesService,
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

    for (const file of files) {
      this.cloudinary.validateImageFile(file);
    }

    const uploadPromises = files.map((file) => this.uploadImage(file));
    const results = await Promise.all(uploadPromises);

    return {
      urls: results.map((r) => r.url),
    };
  }

  private async validateCategory(categoryId: string) {
    if (!isValidObjectId(categoryId)) {
      throw new BadRequestException('categoryId không hợp lệ');
    }

    const category = await this.categories.findByIdOrNull(categoryId);
    if (!category) {
      throw new BadRequestException('Danh mục không tồn tại');
    }

    if (category.parentId === null || category.parentId === undefined) {
      throw new BadRequestException(
        'Sản phẩm chỉ được thuộc danh mục con, không được chọn danh mục cha',
      );
    }
  }

  private async validateVariants(
    variants: ProductVariantDto[],
    excludeProductId?: string,
  ) {
    if (!variants || variants.length === 0) {
      throw new BadRequestException('Sản phẩm cần ít nhất một phiên bản');
    }

    const skuSet = new Set<string>();
    for (const variant of variants) {
      const sku = variant.sku?.trim();
      if (!sku) {
        throw new BadRequestException('Mã SKU không được để trống');
      }
      if (skuSet.has(sku)) {
        throw new BadRequestException(
          `Mã SKU "${sku}" bị trùng lặp trong cùng sản phẩm`,
        );
      }
      skuSet.add(sku);
    }

    const skus = Array.from(skuSet);
    const filter: Record<string, unknown> = {
      'variants.sku': { $in: skus },
    };
    if (excludeProductId) {
      filter._id = { $ne: excludeProductId };
    }

    const conflictProduct = await this.products.findOne(filter).lean();
    if (conflictProduct) {
      const existingSkus = new Set(conflictProduct.variants.map((v) => v.sku));
      const duplicatedSku = skus.find((sku) => existingSkus.has(sku));
      throw new ConflictException(
        `Mã SKU "${duplicatedSku || skus[0]}" đã tồn tại trong hệ thống`,
      );
    }
  }

  private handleMongoError(raw: unknown): never {
    const error = raw as MongoWriteError | undefined;
    if (error?.code === 11000) {
      if (error.keyPattern?.slug || error.message?.includes('slug')) {
        throw new ConflictException('Slug sản phẩm đã tồn tại');
      }
      if (
        error.keyPattern?.['variants.sku'] ||
        error.message?.includes('sku')
      ) {
        throw new ConflictException('Mã SKU đã tồn tại trong hệ thống');
      }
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

  async findAll(params: {
    categoryId?: string;
    name?: string;
    search?: string;
    includeInactive?: string | boolean;
  }) {
    const filter: Record<string, unknown> = {};

    const includeInactive =
      params.includeInactive === true || params.includeInactive === 'true';
    if (!includeInactive) {
      filter.isActive = true;
    }

    if (params.categoryId) {
      if (!isValidObjectId(params.categoryId)) {
        throw new BadRequestException('categoryId không hợp lệ');
      }
      filter.categoryId = params.categoryId;
    }

    const keyword = params.search || params.name;
    if (keyword && typeof keyword === 'string' && keyword.trim().length > 0) {
      filter.name = { $regex: keyword.trim(), $options: 'i' };
    }

    return this.products
      .find(filter)
      .populate('categoryId', 'name slug parentId')
      .sort({ createdAt: -1 })
      .lean();
  }

  async findOne(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    }

    const product = await this.products
      .findById(id)
      .populate('categoryId', 'name slug parentId')
      .lean();

    if (!product) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    return product;
  }

  /** Dùng cho module khác (orders): lấy các sản phẩm đang bán theo danh sách ID. */
  findActiveByIds(ids: string[]) {
    return this.products
      .find({
        _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
        isActive: true,
      })
      .lean();
  }

  async create(dto: CreateProductDto) {
    await this.validateCategory(dto.categoryId);

    const normalizedSlug = dto.slug.trim().toLowerCase();
    const existingSlug = await this.products
      .findOne({ slug: normalizedSlug })
      .lean();
    if (existingSlug) {
      throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
    }

    await this.validateVariants(dto.variants);

    try {
      const created = await this.products.create({
        ...dto,
        slug: normalizedSlug,
        categoryId: new Types.ObjectId(dto.categoryId),
      });

      return await this.findOne(created._id.toString());
    } catch (error) {
      this.handleMongoError(error);
    }
  }

  async update(id: string, dto: UpdateProductDto) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    }

    const existingProduct = await this.products.findById(id).lean();
    if (!existingProduct) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    if (dto.categoryId) {
      await this.validateCategory(dto.categoryId);
    }

    let normalizedSlug: string | undefined;
    if (dto.slug !== undefined) {
      normalizedSlug = dto.slug.trim().toLowerCase();
      const existingSlug = await this.products
        .findOne({ slug: normalizedSlug, _id: { $ne: id } })
        .lean();
      if (existingSlug) {
        throw new ConflictException(`Slug "${dto.slug}" đã tồn tại`);
      }
    }

    if (dto.variants !== undefined) {
      await this.validateVariants(dto.variants, id);
    }

    try {
      const updateData: Record<string, unknown> = {
        ...dto,
        updatedAt: new Date(),
      };
      if (normalizedSlug !== undefined) {
        updateData.slug = normalizedSlug;
      }
      if (dto.categoryId !== undefined) {
        updateData.categoryId = new Types.ObjectId(dto.categoryId);
      }

      const updated = await this.products
        .findByIdAndUpdate(id, updateData, { new: true, runValidators: true })
        .populate('categoryId', 'name slug parentId')
        .lean();

      if (!updated) {
        throw new NotFoundException('Không tìm thấy sản phẩm');
      }

      return updated;
    } catch (error) {
      this.handleMongoError(error);
    }
  }

  async remove(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('ID sản phẩm không hợp lệ');
    }

    const deleted = await this.products.findByIdAndDelete(id).lean();
    if (!deleted) {
      throw new NotFoundException('Không tìm thấy sản phẩm');
    }

    return { message: 'Xóa sản phẩm thành công', deleted: true, id };
  }
}
