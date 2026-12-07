import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import 'multer';

export type UploadedImage = { url: string; publicId: string };

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

/** Upload ảnh lên Cloudinary, dùng chung cho mọi module cần ảnh. */
@Injectable()
export class CloudinaryService {
  constructor(private readonly config: ConfigService) {}

  /** Kiểm tra file trước khi upload: bắt buộc có buffer, JPEG/PNG/WebP, tối đa 5MB. */
  validateImageFile(
    file?: Express.Multer.File,
  ): asserts file is Express.Multer.File {
    if (!file || !file.buffer) {
      throw new BadRequestException('Vui lòng chọn file ảnh để tải lên');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Định dạng file không hợp lệ (${file.mimetype}). Chỉ chấp nhận image/jpeg, image/png, image/webp`,
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `Dung lượng ảnh (${(file.size / (1024 * 1024)).toFixed(2)}MB) vượt quá giới hạn tối đa 5MB`,
      );
    }
  }

  /** Upload một ảnh vào thư mục `folder` trên Cloudinary. */
  async uploadImage(
    file: Express.Multer.File | undefined,
    folder: string,
  ): Promise<UploadedImage> {
    this.validateImageFile(file);
    this.configure();

    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder, resource_type: 'image' },
        (error, result) => {
          if (error || !result) {
            return reject(
              new BadRequestException(
                `Upload ảnh lên Cloudinary thất bại: ${error?.message || 'Unknown error'}`,
              ),
            );
          }
          resolve({ url: result.secure_url, publicId: result.public_id });
        },
      );
      Readable.from(file.buffer).pipe(uploadStream);
    });
  }

  private configure() {
    const cloudName = this.config.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.config.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.config.get<string>('CLOUDINARY_API_SECRET');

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
}
