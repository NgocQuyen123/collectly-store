import { BadRequestException, Injectable } from '@nestjs/common';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { FixedWindowRateLimiter } from '../common/rate-limit/rate-limiter';
import { DeleteMediaDto, ListMediaDto } from './dto/media-library.dto';
import {
  isDeletablePublicId,
  LIBRARY_FOLDER,
  mediaSearchExpression,
} from './media-library';

const DEFAULT_PAGE_SIZE = 40;

/** Thư viện ảnh admin (kiểu Media Library của WordPress): xem mọi ảnh trên Cloudinary, tải lên, xoá. */
@Injectable()
export class MediaLibraryService {
  private readonly uploadLimiter = new FixedWindowRateLimiter({
    limit: 100,
    windowMs: 10 * 60_000,
    message: 'Tải ảnh quá nhiều, vui lòng thử lại sau ít phút.',
  });

  constructor(private readonly cloudinary: CloudinaryService) {}

  list(query: ListMediaDto) {
    return this.cloudinary.searchImages(
      mediaSearchExpression(query.folder),
      query.limit ?? DEFAULT_PAGE_SIZE,
      query.cursor,
    );
  }

  upload(userId: string, file?: Express.Multer.File) {
    this.uploadLimiter.consume(userId);
    return this.cloudinary.uploadImage(file, LIBRARY_FOLDER);
  }

  async remove(dto: DeleteMediaDto) {
    if (!isDeletablePublicId(dto.publicId)) {
      throw new BadRequestException('Không được xoá ảnh ngoài thư viện');
    }
    const deleted = await this.cloudinary.deleteImage(dto.publicId);
    if (!deleted) {
      throw new BadRequestException('Không tìm thấy ảnh hoặc ảnh đã bị xoá');
    }
    return { deleted: true };
  }
}
