import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { decryptSecret, encryptSecret } from '../common/security/secret-box';
import { ViettelPostClient } from '../locations/viettelpost.client';
import { UpdateShippingSettingsDto } from './dto/shipping-admin.dto';
import { DEFAULT_FALLBACK_FEES, type FallbackFees } from './shipping-regions';
import {
  ShippingSetting,
  ShippingSettingDocument,
} from './schemas/shipping-setting.schema';
import type { WaybillSender } from './viettelpost-waybill';

type ViettelPostInventory = {
  groupaddressId?: number;
  cusId?: number;
  name?: string;
  phone?: string;
  address?: string;
  provinceId?: number;
  districtId?: number;
  wardsId?: number;
};

const envNumber = (value?: string) => {
  const parsed = Number(value?.trim());
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined;
};

/**
 * Cấu hình ViettelPost (UC29): token API (mã hoá trước khi lưu), kho lấy hàng, dịch vụ, người trả phí,
 * khối lượng mặc định, bảng phí dự phòng. Giá trị trong DB ưu tiên hơn biến môi trường.
 */
@Injectable()
export class ShippingSettingsService {
  constructor(
    @InjectModel(ShippingSetting.name)
    private readonly settings: Model<ShippingSettingDocument>,
    private readonly viettelPost: ViettelPostClient,
    private readonly config: ConfigService,
  ) {}

  /** Cấu hình cho trang quản trị (không bao giờ trả token). */
  async getForAdmin() {
    const setting = await this.load();
    const { tokenEncrypted, ...rest } = setting;
    return {
      ...rest,
      hasToken: Boolean(tokenEncrypted || this.envToken()),
      tokenSource: tokenEncrypted
        ? 'database'
        : this.envToken()
          ? 'env'
          : 'none',
      sender: await this.getSender(),
      fallbackFees: this.fallbackFeesOf(setting),
    };
  }

  /** Kiểm tra kết nối bằng token và trả danh sách kho lấy hàng của shop. */
  async testConnection(token?: string) {
    const value = token?.trim() || (await this.getToken());
    const payload = await this.viettelPost.requestJson<{
      status?: number;
      error?: boolean;
      message?: string;
      data?: ViettelPostInventory[];
    }>('/v2/user/listInventory', {
      method: 'GET',
      token: value,
      label: 'lấy danh sách kho',
    });
    if (
      !payload ||
      payload.error === true ||
      (payload.status !== undefined && payload.status !== 200) ||
      !Array.isArray(payload.data)
    ) {
      throw new BadRequestException(
        payload?.message || 'Kết nối ViettelPost thất bại. Kiểm tra lại token.',
      );
    }
    return payload.data.map((item) => ({
      groupAddressId: item.groupaddressId,
      cusId: item.cusId,
      name: item.name,
      phone: item.phone,
      address: item.address,
      provinceId: item.provinceId,
      districtId: item.districtId,
      wardId: item.wardsId,
    }));
  }

  /** Lưu cấu hình; token mới phải kết nối được mới lưu (UC29 3a). */
  async update(dto: UpdateShippingSettingsDto) {
    const set: Record<string, unknown> = {};
    const token = dto.token?.trim();
    if (token) {
      await this.testConnection(token);
      set.tokenEncrypted = encryptSecret(token, this.encryptionKey());
      set.tokenHint = `••••${token.slice(-4)}`;
    }
    if (dto.sender) set.sender = dto.sender;
    if (dto.defaultServiceCode)
      set.defaultServiceCode = dto.defaultServiceCode.trim().toUpperCase();
    if (dto.payer) set.payer = dto.payer;
    if (dto.defaultWeight) set.defaultWeight = dto.defaultWeight;
    if (dto.fallbackFees) set.fallbackFees = dto.fallbackFees;
    await this.settings.updateOne(
      { key: 'default' },
      { $set: set },
      { upsert: true },
    );
    return this.getForAdmin();
  }

  async getToken() {
    const setting = await this.load();
    if (setting.tokenEncrypted) {
      try {
        return decryptSecret(setting.tokenEncrypted, this.encryptionKey());
      } catch {
        throw new ServiceUnavailableException(
          'Không giải mã được token ViettelPost. Hãy nhập lại token trong Cài đặt vận chuyển.',
        );
      }
    }
    const token = this.envToken();
    if (!token)
      throw new ServiceUnavailableException(
        'Chưa cấu hình token ViettelPost (Cài đặt vận chuyển).',
      );
    return token;
  }

  /** Thông tin người gửi / kho lấy hàng: DB trước, biến môi trường sau. */
  async getSender(): Promise<
    Partial<WaybillSender> & { provinceName?: string }
  > {
    const sender = (await this.load()).sender ?? {};
    return {
      name: sender.name || 'Collectly Store',
      phone: sender.phone || '',
      address:
        sender.address ||
        this.config.get<string>('VIETTELPOST_SENDER_ADDRESS')?.trim() ||
        '',
      provinceId:
        sender.provinceId ??
        envNumber(this.config.get<string>('VIETTELPOST_SENDER_PROVINCE')),
      provinceName: sender.provinceName,
      districtId:
        sender.districtId ??
        envNumber(this.config.get<string>('VIETTELPOST_SENDER_DISTRICT')),
      wardId:
        sender.wardId ??
        envNumber(this.config.get<string>('VIETTELPOST_SENDER_WARD')),
      groupAddressId: sender.groupAddressId,
      cusId: sender.cusId,
    };
  }

  async getDefaults() {
    const setting = await this.load();
    return {
      defaultServiceCode: setting.defaultServiceCode || 'VCN',
      payer: setting.payer || 1,
      defaultWeight: setting.defaultWeight || 500,
      fallbackFees: this.fallbackFeesOf(setting),
    };
  }

  private fallbackFeesOf(setting: Partial<ShippingSetting>): FallbackFees {
    return { ...DEFAULT_FALLBACK_FEES, ...(setting.fallbackFees ?? {}) };
  }

  private async load(): Promise<
    Partial<ShippingSetting> & { tokenEncrypted?: string }
  > {
    return (
      (await this.settings.findOne({ key: 'default' }).lean()) ?? {
        key: 'default',
      }
    );
  }

  private envToken() {
    return this.config.get<string>('VIETTELPOST_TOKEN')?.trim() || '';
  }

  private encryptionKey() {
    const key =
      this.config.get<string>('SETTINGS_ENCRYPTION_KEY') ||
      this.config.get<string>('JWT_SECRET');
    if (!key)
      throw new ServiceUnavailableException(
        'Thiếu SETTINGS_ENCRYPTION_KEY trong backend/.env.',
      );
    return key;
  }
}
