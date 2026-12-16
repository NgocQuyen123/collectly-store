import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';
import 'multer';

export type UploadedImage = { url: string; publicId: string };

/** Một ảnh trên Cloudinary (thư viện ảnh admin). */
export type CloudImage = {
  publicId: string;
  url: string;
  folder: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  createdAt: string;
};

export type CloudImagePage = {
  items: CloudImage[];
  total: number;
  nextCursor?: string;
};

type SearchResource = {
  public_id: string;
  secure_url: string;
  folder?: string;
  asset_folder?: string;
  format: string;
  width: number;
  height: number;
  bytes: number;
  created_at: string;
};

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

  /**
   * Liệt kê ảnh bằng Search API của Cloudinary, mới nhất trước.
   * `expression` theo cú pháp Search (vd `folder="collectly-store/products"`); phân trang bằng `cursor`.
   */
  async searchImages(
    expression: string,
    limit: number,
    cursor?: string,
  ): Promise<CloudImagePage> {
    this.configure();
    let search = cloudinary.search
      .expression(`resource_type:image AND (${expression})`)
      .sort_by('created_at', 'desc')
      .max_results(limit);
    if (cursor) search = search.next_cursor(cursor);
    try {
      const result = (await search.execute()) as {
        resources: SearchResource[];
        total_count: number;
        next_cursor?: string;
      };
      return {
        items: result.resources.map((resource) => ({
          publicId: resource.public_id,
          url: resource.secure_url,
          folder: resource.asset_folder ?? resource.folder ?? '',
          format: resource.format,
          width: resource.width,
          height: resource.height,
          bytes: resource.bytes,
          createdAt: resource.created_at,
        })),
        total: result.total_count,
        nextCursor: result.next_cursor || undefined,
      };
    } catch (error) {
      throw new BadRequestException(
        `Không lấy được danh sách ảnh từ Cloudinary: ${cloudinaryMessage(error)}`,
      );
    }
  }

  /** Xoá hẳn một ảnh trên Cloudinary (đã tải lên thì CDN có thể còn giữ bản cache một thời gian). */
  async deleteImage(publicId: string): Promise<boolean> {
    this.configure();
    try {
      const result = (await cloudinary.uploader.destroy(publicId, {
        resource_type: 'image',
        invalidate: true,
      })) as { result?: string };
      return result.result === 'ok';
    } catch (error) {
      throw new BadRequestException(
        `Không xoá được ảnh trên Cloudinary: ${cloudinaryMessage(error)}`,
      );
    }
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

/** Lỗi của SDK Cloudinary có thể là `{ error: { message } }` hoặc `Error`. */
function cloudinaryMessage(error: unknown) {
  const wrapped = error as { error?: { message?: string }; message?: string };
  return wrapped?.error?.message || wrapped?.message || 'Unknown error';
}
