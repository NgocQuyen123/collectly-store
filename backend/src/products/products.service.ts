import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Readable } from 'stream';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { ProductVariantDto } from './dto/product-variant.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Product, ProductDocument } from './schemas/product.schema';
import 'multer';

@Injectable()
export class ProductsService {
  constructor(
    @InjectModel(Product.name) private readonly products: Model<ProductDocument>,
    @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
    private readonly configService: ConfigService,
  ) {}

  private ensureCloudinaryConfig() {
    const cloudName =
      this.configService.get<string>('CLOUDINARY_CLOUD_NAME') ||
      process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey =
      this.configService.get<string>('CLOUDINARY_API_KEY') ||
      process.env.CLOUDINARY_API_KEY;
    const apiSecret =
      this.configService.get<string>('CLOUDINARY_API_SECRET') ||
      process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      throw new BadRequestException(
        'Chưa cấu hình thông tin Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET)',
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });
  }

  private validateImageFile(
    file?: Express.Multer.File,
  ): asserts file is Express.Multer.File {
    if (!file || !file.buffer) {
      throw new BadRequestException('Vui lòng chọn file ảnh để tải lên');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Định dạng file không hợp lệ (${file.mimetype}). Chỉ chấp nhận image/jpeg, image/png, image/webp`,
      );
    }

    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      throw new BadRequestException(
        `Dung lượng ảnh (${(file.size / (1024 * 1024)).toFixed(2)}MB) vượt quá giới hạn tối đa 5MB`,
      );
    }
  }

  async uploadImage(file?: Express.Multer.File): Promise<{ url: string; publicId: string }> {
    this.validateImageFile(file);
    this.ensureCloudinaryConfig();

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder: 'collectly-store/products',
          resource_type: 'image',
        },
        (error, result) => {
          if (error || !result) {
            return reject(
              new BadRequestException(
                `Upload ảnh lên Cloudinary thất bại: ${error?.message || 'Unknown error'}`,
              ),
            );
          }
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
          });
        },
      );

      Readable.from(file.buffer).pipe(uploadStream);
    });
  }

  async uploadImages(files?: Express.Multer.File[]): Promise<{ urls: string[] }> {
    if (!files || files.length === 0) {
      throw new BadRequestException('Vui lòng chọn ít nhất một file ảnh để tải lên');
    }

    for (const file of files) {
      this.validateImageFile(file);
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

    const category = await this.categoryModel.findById(categoryId).lean();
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
        throw new BadRequestException(`Mã SKU "${sku}" bị trùng lặp trong cùng sản phẩm`);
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

  private handleMongoError(error: any): never {
    if (error?.code === 11000) {
      if (error.keyPattern?.slug || error.message?.includes('slug')) {
        throw new ConflictException('Slug sản phẩm đã tồn tại');
      }
      if (error.keyPattern?.['variants.sku'] || error.message?.includes('sku')) {
        throw new ConflictException('Mã SKU đã tồn tại trong hệ thống');
      }
      throw new ConflictException('Dữ liệu sản phẩm bị trùng lặp');
    }
    if (error?.code === 121) {
      const details = error?.errInfo?.details
        ? JSON.stringify(error.errInfo.details)
        : error?.message;
      throw new BadRequestException(`Dữ liệu không khớp schema database (code 121): ${details}`);
    }
    throw error;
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

  async create(dto: CreateProductDto) {
    await this.validateCategory(dto.categoryId);

    const normalizedSlug = dto.slug.trim().toLowerCase();
    const existingSlug = await this.products.findOne({ slug: normalizedSlug }).lean();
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
