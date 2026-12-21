import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ViettelPostClient } from '../locations/viettelpost.client';
import { ShippingSettingsService } from './shipping-settings.service';
import {
  buildWaybillPayload,
  type WaybillInput,
  type WaybillSender,
} from './viettelpost-waybill';

type ViettelPostResponse<T> = {
  status?: number;
  error?: boolean;
  message?: string;
  data?: T;
};
type CreateOrderData = {
  ORDER_NUMBER?: string;
  MONEY_TOTAL?: number;
  KPI_HT?: number;
};

export type CreatedWaybill = {
  trackingCode: string;
  fee: number;
  expectedHours?: number;
};

/** Vận đơn ViettelPost (UC28): tạo, huỷ, in nhãn. */
@Injectable()
export class ShipmentsService {
  private readonly logger = new Logger(ShipmentsService.name);

  constructor(
    private readonly viettelPost: ViettelPostClient,
    private readonly settings: ShippingSettingsService,
    private readonly config: ConfigService,
  ) {}

  /** Thông tin điền sẵn cho form tạo vận đơn (kho, dịch vụ, người trả phí). */
  async draftDefaults() {
    const [sender, defaults] = await Promise.all([
      this.settings.getSender(),
      this.settings.getDefaults(),
    ]);
    return { sender, ...defaults };
  }

  async create(
    input: Omit<WaybillInput, 'payer'> & { payer?: number },
  ): Promise<CreatedWaybill> {
    const [token, sender, defaults] = await Promise.all([
      this.settings.getToken(),
      this.settings.getSender(),
      this.settings.getDefaults(),
    ]);
    if (
      !sender.provinceId ||
      !sender.wardId ||
      !sender.address ||
      !sender.phone
    ) {
      throw new BadRequestException(
        'Chưa cấu hình đầy đủ kho lấy hàng trong Cài đặt vận chuyển.',
      );
    }
    const payload = buildWaybillPayload(sender as WaybillSender, {
      ...input,
      payer: input.payer ?? defaults.payer,
    });
    const response = await this.viettelPost.requestJson<
      ViettelPostResponse<CreateOrderData>
    >('/v2/order/createOrder', {
      method: 'POST',
      body: payload,
      token,
      cookie: this.orderCookie,
      label: 'tạo vận đơn',
    });
    // ViettelPost từ chối (sai địa chỉ, vượt khối lượng…) → trả nguyên thông báo để admin sửa (UC28 4a).
    if (
      !response ||
      response.error ||
      (response.status !== undefined && response.status !== 200) ||
      !response.data?.ORDER_NUMBER
    ) {
      this.logger.warn(
        `ViettelPost từ chối tạo vận đơn ${input.orderCode}: ${response?.message}`,
      );
      throw new BadRequestException(
        `ViettelPost từ chối tạo vận đơn: ${response?.message || 'Dữ liệu không hợp lệ'}`,
      );
    }
    return {
      trackingCode: response.data.ORDER_NUMBER,
      fee: Number(response.data.MONEY_TOTAL) || 0,
      expectedHours: response.data.KPI_HT,
    };
  }

  /** Huỷ vận đơn trước khi bưu tá lấy hàng (UC28 1a). */
  async cancel(trackingCode: string, note: string) {
    const token = await this.settings.getToken();
    const response = await this.viettelPost.requestJson<
      ViettelPostResponse<unknown>
    >('/v2/order/UpdateOrder', {
      method: 'POST',
      body: { TYPE: 4, ORDER_NUMBER: trackingCode, NOTE: note },
      token,
      cookie: this.orderCookie,
      label: 'huỷ vận đơn',
    });
    if (
      !response ||
      response.error ||
      (response.status !== undefined && response.status !== 200)
    ) {
      throw new BadRequestException(
        `ViettelPost không huỷ được vận đơn: ${response?.message || 'Lỗi không xác định'}`,
      );
    }
  }

  /** Token bí mật ViettelPost gửi kèm webhook, cấu hình ở VIETTELPOST_WEBHOOK_TOKEN. */
  get webhookToken() {
    return this.config.get<string>('VIETTELPOST_WEBHOOK_TOKEN')?.trim() || '';
  }

  private get orderCookie() {
    return this.config.get<string>('VIETTELPOST_ORDER_COOKIE');
  }
}
