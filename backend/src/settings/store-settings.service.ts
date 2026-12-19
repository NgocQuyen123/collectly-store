import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MailService } from '../common/mail/mail.service';
import { UpdateStoreSettingsDto } from './dto/store-settings.dto';
import {
  StoreSettingsDocument,
  StoreSettingsRecord,
} from './schemas/store-settings.schema';

export type StoreSettings = {
  lowStockThreshold: number;
  lowStockAlert: boolean;
  orderExpireMinutes: number;
  staffTwoFactor: boolean;
};

/** Giữ kết quả trong bộ nhớ một lúc: các luồng đặt hàng / trừ kho đọc cài đặt rất thường xuyên. */
const CACHE_MS = 30_000;

/** Số nguyên trong khoảng [min, max], sai thì lấy `fallback`. */
export function intSetting(
  raw: unknown,
  fallback: number,
  min: number,
  max: number,
) {
  const value = Number(raw);
  return Number.isInteger(value) && value >= min && value <= max
    ? value
    : fallback;
}

/** Cài đặt vận hành chung (admin sửa trên giao diện); giá trị trong DB ưu tiên hơn `.env`. */
@Injectable()
export class StoreSettingsService {
  private cache?: { value: StoreSettings; at: number };

  constructor(
    @InjectModel(StoreSettingsRecord.name)
    private readonly settings: Model<StoreSettingsDocument>,
    private readonly config: ConfigService,
    private readonly mail: MailService,
  ) {}

  private defaults(): StoreSettings {
    return {
      lowStockThreshold: intSetting(
        this.config.get<string>('LOW_STOCK_THRESHOLD'),
        5,
        0,
        1000,
      ),
      lowStockAlert: true,
      orderExpireMinutes: intSetting(
        this.config.get<string>('ORDER_EXPIRE_MINUTES'),
        30,
        5,
        1440,
      ),
      staffTwoFactor: false,
    };
  }

  async get(): Promise<StoreSettings> {
    if (this.cache && Date.now() - this.cache.at < CACHE_MS)
      return this.cache.value;
    const saved = await this.settings.findOne({ key: 'default' }).lean();
    const fallback = this.defaults();
    const value: StoreSettings = {
      lowStockThreshold: saved?.lowStockThreshold ?? fallback.lowStockThreshold,
      lowStockAlert: saved?.lowStockAlert ?? fallback.lowStockAlert,
      orderExpireMinutes:
        saved?.orderExpireMinutes ?? fallback.orderExpireMinutes,
      staffTwoFactor: saved?.staffTwoFactor ?? fallback.staffTwoFactor,
    };
    this.cache = { value, at: Date.now() };
    return value;
  }

  async update(dto: UpdateStoreSettingsDto, actorName?: string) {
    // Bật 2 lớp khi chưa có SMTP → không ai (kể cả admin) nhận được mã để đăng nhập.
    if (dto.staffTwoFactor && !this.mail.isConfigured())
      throw new BadRequestException(
        'Chưa cấu hình gửi email (SMTP_* trong backend/.env) nên chưa bật được xác thực 2 lớp.',
      );
    await this.settings.updateOne(
      { key: 'default' },
      {
        $set: {
          lowStockThreshold: dto.lowStockThreshold,
          lowStockAlert: dto.lowStockAlert,
          orderExpireMinutes: dto.orderExpireMinutes,
          staffTwoFactor: dto.staffTwoFactor,
          updatedBy: actorName,
        },
      },
      { upsert: true },
    );
    this.cache = undefined;
    return this.get();
  }
}
