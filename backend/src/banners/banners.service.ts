import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CloudinaryService } from '../common/cloudinary/cloudinary.service';
import { BannerDto } from './dto/banner.dto';
import { Banner, BannerDocument } from './schemas/banner.schema';

@Injectable()
export class BannersService {
  constructor(
    @InjectModel(Banner.name) private readonly banners: Model<BannerDocument>,
    private readonly cloudinary: CloudinaryService,
  ) {}

  /** Banner đang hiển thị (trong thời hạn). */
  listActive(position?: 'hero' | 'promo') {
    const now = new Date();
    return this.banners
      .find({
        isActive: true,
        ...(position ? { position } : {}),
        $and: [
          {
            $or: [
              { startsAt: null },
              { startsAt: { $exists: false } },
              { startsAt: { $lte: now } },
            ],
          },
          {
            $or: [
              { endsAt: null },
              { endsAt: { $exists: false } },
              { endsAt: { $gte: now } },
            ],
          },
        ],
      })
      .sort({ sortOrder: 1, createdAt: -1 })
      .limit(10)
      .lean();
  }

  listAll() {
    return this.banners
      .find()
      .sort({ position: 1, sortOrder: 1, createdAt: -1 })
      .lean();
  }

  uploadImage(file?: Express.Multer.File) {
    return this.cloudinary.uploadImage(file, 'collectly-store/banners');
  }

  create(dto: BannerDto) {
    this.validateDates(dto);
    return this.banners.create(dto).then((banner) => banner.toObject());
  }

  async update(id: string, dto: BannerDto) {
    this.validateDates(dto);
    const banner = isValidObjectId(id)
      ? await this.banners
          .findByIdAndUpdate(id, { $set: dto }, { new: true })
          .lean()
      : null;
    if (!banner) throw new NotFoundException('Không tìm thấy banner');
    return banner;
  }

  async remove(id: string) {
    const banner = isValidObjectId(id)
      ? await this.banners.findByIdAndDelete(id).lean()
      : null;
    if (!banner) throw new NotFoundException('Không tìm thấy banner');
    return { deleted: true };
  }

  private validateDates(dto: BannerDto) {
    if (dto.startsAt && dto.endsAt && dto.startsAt > dto.endsAt) {
      throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu');
    }
  }
}
