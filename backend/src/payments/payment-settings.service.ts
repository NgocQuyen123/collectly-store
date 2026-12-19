import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { decryptSecret, encryptSecret } from '../common/security/secret-box';
import { UpdatePaymentSettingsDto } from './dto/payment-settings.dto';
import {
  PaymentSetting,
  PaymentSettingDocument,
} from './schemas/payment-setting.schema';

/** Cấu hình SePay (tài khoản nhận tiền, khoá webhook). Giá trị trong DB ưu tiên hơn biến môi trường. */
@Injectable()
export class PaymentSettingsService {
  constructor(
    @InjectModel(PaymentSetting.name)
    private readonly settings: Model<PaymentSettingDocument>,
    private readonly config: ConfigService,
  ) {}

  async getBank() {
    const setting = await this.load();
    return {
      bankName:
        setting?.bankName || this.config.get<string>('BANK_NAME') || 'TPBank',
      bankAccount:
        setting?.bankAccount ||
        this.config.get<string>('BANK_ACCOUNT') ||
        '00002346971',
    };
  }

  async getWebhookSecret() {
    const sealed = (await this.load())?.webhookSecretEncrypted;
    if (!sealed) return this.envSecret();
    try {
      return decryptSecret(sealed, this.encryptionKey());
    } catch {
      throw new ServiceUnavailableException(
        'Không giải mã được khoá webhook SePay. Hãy nhập lại trong Cấu hình SePay.',
      );
    }
  }

  /** Cấu hình cho trang quản trị: không bao giờ trả khoá. */
  async getForAdmin() {
    const setting = await this.load();
    return {
      ...(await this.getBank()),
      secretSource: setting?.webhookSecretEncrypted
        ? 'database'
        : this.envSecret()
          ? 'env'
          : 'none',
      secretHint: setting?.webhookSecretHint ?? '',
      webhookPath: '/api/sepay-webhook',
    };
  }

  async update(dto: UpdatePaymentSettingsDto) {
    const set: Record<string, string> = {
      bankName: dto.bankName.trim(),
      bankAccount: dto.bankAccount.trim(),
    };
    const secret = dto.webhookSecret?.trim();
    if (secret) {
      set.webhookSecretEncrypted = encryptSecret(secret, this.encryptionKey());
      set.webhookSecretHint = `••••${secret.slice(-4)}`;
    }
    await this.settings.updateOne(
      { key: 'default' },
      { $set: set },
      { upsert: true },
    );
    return this.getForAdmin();
  }

  private load() {
    return this.settings.findOne({ key: 'default' }).lean();
  }

  private envSecret() {
    return (
      this.config.get<string>('SEPAY_WEBHOOK_SECRET') ||
      this.config.get<string>('SEPAY_WEBHOOK_KEY')
    );
  }

  private encryptionKey() {
    const key =
      this.config.get<string>('SETTINGS_ENCRYPTION_KEY') ||
      this.config.get<string>('JWT_SECRET');
    if (!key)
      throw new ServiceUnavailableException(
        'Thiếu SETTINGS_ENCRYPTION_KEY hoặc JWT_SECRET để mã hoá khoá.',
      );
    return key;
  }
}
