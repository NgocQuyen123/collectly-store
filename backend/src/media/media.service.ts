import { Injectable } from '@nestjs/common';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { FixedWindowRateLimiter } from '../common/rate-limit/rate-limiter';

/** Upload ảnh của khách (ảnh đánh giá UC18, ảnh đổi trả UC19, ảnh chat UC21). */
@Injectable()
export class MediaService {
  private readonly limiter = new FixedWindowRateLimiter({
    limit: 30,
    windowMs: 10 * 60_000,
    message: 'Bạn tải ảnh quá nhiều, vui lòng thử lại sau ít phút.',
  });

  constructor(private readonly cloudinary: CloudinaryService) {}

  uploadImage(userId: string, file?: Express.Multer.File) {
    this.limiter.consume(userId);
    return this.cloudinary.uploadImage(
      file,
      'collectly-store/customer-uploads',
    );
  }

  uploadReturnVideo(userId: string, file?: Express.Multer.File) {
    this.limiter.consume(userId);
    return this.cloudinary.uploadReturnVideo(file);
  }
}
