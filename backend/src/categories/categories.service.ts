import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { v2 as cloudinary } from 'cloudinary';
import { Model } from 'mongoose';
import { Readable } from 'stream';
import { Category, CategoryDocument } from './schemas/category.schema';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import 'multer';

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private readonly categories: Model<CategoryDocument>,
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

    cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret });
  }

  private validateImageFile(file?: Express.Multer.File): asserts file is Express.Multer.File {
    if (!file || !file.buffer) {
      throw new BadRequestException('Vui lòng chọn file ảnh để tải lên');
    }

    const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedMimeTypes.includes(file.mimetype)) {
      throw new BadRequestException(
        `Định dạng file không hợp lệ (${file.mimetype}). Chỉ chấp nhận image/jpeg, image/png, image/webp`,
      );
    }

    const maxSize = 5 * 1024 * 1024;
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
        { folder: 'collectly-store/categories', resource_type: 'image' },
        (error, result) => {
          if (error || !result) {
            return reject(new BadRequestException(
              `Upload ảnh lên Cloudinary thất bại: ${error?.message || 'Unknown error'}`,
            ));
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      Readable.from(file.buffer).pipe(uploadStream);
    });
  }
  findAll() { return this.categories.find().sort({ order: 1, name: 1 }).lean(); }
  async findOne(id: string) {
    const category = await this.categories.findById(id).lean();
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return category;
  }
  async create(dto: CreateCategoryDto) {
    try {
      return await this.categories.create(dto);
    } catch (error) {
      this.handleWriteError(error);
    }
  }
  async update(id: string, dto: UpdateCategoryDto) {
    try {
      const category = await this.categories.findByIdAndUpdate(id, dto, { new: true, runValidators: true });
      if (!category) throw new NotFoundException('Không tìm thấy danh mục');
      return category;
    } catch (error) {
      this.handleWriteError(error);
    }
  }
  private handleWriteError(error: unknown): never {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 11000) {
      throw new ConflictException('Slug danh mục đã tồn tại');
    }
    throw error;
  }
  async remove(id: string) {
    const category = await this.categories.findByIdAndDelete(id);
    if (!category) throw new NotFoundException('Không tìm thấy danh mục');
    return { deleted: true };
  }
}
