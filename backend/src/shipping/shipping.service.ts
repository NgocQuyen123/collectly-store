import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ViettelPostClient } from '../locations/viettelpost.client';
import { CalculateShippingPriceByIdsDto } from './dto/calculate-shipping-price-by-ids.dto';
import { CalculateShippingPriceDto } from './dto/calculate-shipping-price.dto';
import type {
  ShippingExtraService,
  ShippingFeeQuote,
  ShippingPriceEstimate,
  ShippingResolvedAddress,
  ShippingServiceOption,
  ViettelPostExtraService,
  ViettelPostGetPriceResponse,
  ViettelPostPriceAllNlpResponse,
  ViettelPostResolvedAddress,
  ViettelPostServiceResult,
} from './shipping.types';

@Injectable()
export class ShippingService {
  private readonly logger = new Logger(ShippingService.name);

  constructor(
    private readonly config: ConfigService,
    private readonly viettelPost: ViettelPostClient,
  ) {}

  async calculatePrices(
    dto: CalculateShippingPriceDto,
  ): Promise<ShippingPriceEstimate> {
    const token = this.getRequiredToken();

    const senderAddress =
      dto.senderAddress?.trim() ||
      this.config.get<string>('VIETTELPOST_SENDER_ADDRESS')?.trim();
    if (!senderAddress) {
      throw new BadRequestException(
        'Vui lòng cung cấp địa chỉ người gửi (senderAddress)',
      );
    }

    const receiverAddress = dto.receiverAddress.trim();
    if (!receiverAddress) {
      throw new BadRequestException('Vui lòng nhập địa chỉ người nhận');
    }

    const requestBody: Record<string, unknown> = {
      SENDER_ADDRESS: senderAddress,
      RECEIVER_ADDRESS: receiverAddress,
      PRODUCT_TYPE: dto.productType ?? 'HH',
      PRODUCT_WEIGHT: dto.productWeight,
      PRODUCT_PRICE: dto.productPrice ?? 0,
      MONEY_COLLECTION: dto.moneyCollection ?? 0,
      PRODUCT_LENGTH: dto.productLength ?? 0,
      PRODUCT_WIDTH: dto.productWidth ?? 0,
      PRODUCT_HEIGHT: dto.productHeight ?? 0,
      TYPE: dto.type ?? 1,
    };

    if (dto.receiverProvince !== undefined) {
      requestBody.RECEIVER_PROVINCE = dto.receiverProvince;
    }

    const payload =
      await this.viettelPost.requestJson<ViettelPostPriceAllNlpResponse>(
        '/v2/order/getPriceAllNlp',
        {
          method: 'POST',
          body: requestBody,
          token,
          cookie: this.orderCookie,
          label: 'tra cứu cước vận chuyển',
        },
      );

    this.assertUpstreamValid(
      payload,
      Array.isArray(payload?.RESULT),
      'tra cứu cước vận chuyển',
    );

    return {
      senderAddress: this.normalizeAddress(payload.SENDER_ADDRESS),
      receiverAddress: this.normalizeAddress(payload.RECEIVER_ADDRESS),
      services: (payload.RESULT ?? [])
        .map((item) => this.normalizeService(item))
        .filter((item): item is ShippingServiceOption => item !== null),
    };
  }

  async calculatePriceByIds(
    dto: CalculateShippingPriceByIdsDto,
  ): Promise<ShippingFeeQuote> {
    const token = this.getRequiredToken();

    const senderProvince = this.resolveSenderLocationId(
      dto.senderProvince,
      'VIETTELPOST_SENDER_PROVINCE',
      'senderProvince',
    );
    const senderDistrict = this.resolveSenderLocationId(
      dto.senderDistrict,
      'VIETTELPOST_SENDER_DISTRICT',
      'senderDistrict',
    );
    const senderWard = this.resolveSenderLocationId(
      dto.senderWard,
      'VIETTELPOST_SENDER_WARD',
      'senderWard',
    );

    const orderService = dto.orderService.trim();
    if (!orderService) {
      throw new BadRequestException(
        'Vui lòng nhập mã dịch vụ chính (orderService)',
      );
    }

    const requestBody = {
      PRODUCT_WEIGHT: dto.productWeight,
      PRODUCT_PRICE: dto.productPrice ?? 0,
      MONEY_COLLECTION: dto.moneyCollection ?? 0,
      ORDER_SERVICE: orderService,
      ORDER_SERVICE_ADD: dto.orderServiceAdd?.trim() ?? '',
      SENDER_PROVINCE: senderProvince,
      SENDER_DISTRICT: senderDistrict,
      SENDER_WARD: senderWard,
      RECEIVER_PROVINCE: dto.receiverProvince,
      RECEIVER_DISTRICT: dto.receiverDistrict,
      RECEIVER_WARD: dto.receiverWard,
      PRODUCT_LENGTH: dto.productLength ?? 0,
      PRODUCT_WIDTH: dto.productWidth ?? 0,
      PRODUCT_HEIGHT: dto.productHeight ?? 0,
      PRODUCT_TYPE: dto.productType ?? 'HH',
      NATIONAL_TYPE: dto.nationalType ?? 1,
    };

    const payload =
      await this.viettelPost.requestJson<ViettelPostGetPriceResponse>(
        '/v2/order/getPrice',
        {
          method: 'POST',
          body: requestBody,
          token,
          cookie: this.orderCookie,
          label: 'tính cước vận chuyển theo ID',
        },
      );

    this.assertUpstreamValid(
      payload,
      Boolean(payload?.data && typeof payload.data === 'object'),
      'tính cước vận chuyển theo ID',
    );

    const data = payload.data!;
    return {
      moneyTotalOld: this.finiteOrZero(data.MONEY_TOTAL_OLD),
      moneyTotal: this.finiteOrZero(data.MONEY_TOTAL),
      moneyTotalFee: this.finiteOrZero(data.MONEY_TOTAL_FEE),
      moneyFee: this.finiteOrZero(data.MONEY_FEE),
      moneyCollectionFee: this.finiteOrZero(data.MONEY_COLLECTION_FEE),
      moneyOtherFee: this.finiteOrZero(data.MONEY_OTHER_FEE),
      moneyVas: this.finiteOrZero(data.MONEY_VAS),
      moneyVat: this.finiteOrZero(data.MONEY_VAT),
      kpiHt: this.finiteOrZero(data.KPI_HT),
    };
  }

  private get orderCookie(): string | undefined {
    return this.config.get<string>('VIETTELPOST_ORDER_COOKIE');
  }

  private getRequiredToken(): string {
    const token = this.config.get<string>('VIETTELPOST_TOKEN')?.trim();
    if (!token) {
      throw new ServiceUnavailableException(
        'ViettelPost Token chưa được cấu hình (VIETTELPOST_TOKEN)',
      );
    }
    return token;
  }

  private resolveSenderLocationId(
    value: number | undefined,
    envKey: string,
    fieldName: string,
  ): number {
    if (value !== undefined) {
      if (!Number.isInteger(value) || value <= 0) {
        throw new BadRequestException(`${fieldName} phải là số nguyên dương`);
      }
      return value;
    }

    const raw = this.config.get<string>(envKey)?.trim();
    if (raw) {
      const parsed = Number(raw);
      if (Number.isInteger(parsed) && parsed > 0) {
        return parsed;
      }
    }

    throw new BadRequestException(
      `Vui lòng cung cấp ${fieldName} hoặc cấu hình ${envKey}`,
    );
  }

  private assertUpstreamValid(
    payload: { status?: number; error?: boolean; message?: string } | null,
    hasRequiredData: boolean,
    label: string,
  ) {
    if (
      !payload ||
      typeof payload !== 'object' ||
      payload.error === true ||
      (payload.status !== undefined && payload.status !== 200) ||
      !hasRequiredData
    ) {
      const upstreamMessage =
        typeof payload?.message === 'string' && payload.message.trim()
          ? payload.message.trim()
          : `Dữ liệu ${label} trả về không hợp lệ`;
      this.logger.warn(`API ${label} ViettelPost báo lỗi: ${upstreamMessage}`);
      throw new BadGatewayException(upstreamMessage);
    }
  }

  private normalizeAddress(
    address?: ViettelPostResolvedAddress,
  ): ShippingResolvedAddress | null {
    if (!address || typeof address !== 'object') {
      return null;
    }

    return {
      provinceId: this.finiteOrNull(address.PROVINCE_ID),
      districtId: this.finiteOrNull(address.DISTRICT_ID),
      wardId: this.finiteOrNull(address.WARD_ID),
      address:
        typeof address.ADDRESS === 'string' ? address.ADDRESS.trim() : '',
    };
  }

  private normalizeService(
    item: ViettelPostServiceResult,
  ): ShippingServiceOption | null {
    if (!item || typeof item !== 'object') {
      return null;
    }

    const serviceCode =
      typeof item.MA_DV_CHINH === 'string' ? item.MA_DV_CHINH.trim() : '';
    const serviceName =
      typeof item.TEN_DICHVU === 'string' ? item.TEN_DICHVU.trim() : '';
    if (
      !serviceCode ||
      !serviceName ||
      typeof item.GIA_CUOC !== 'number' ||
      !Number.isFinite(item.GIA_CUOC)
    ) {
      return null;
    }

    const extraServices = Array.isArray(item.EXTRA_SERVICE)
      ? item.EXTRA_SERVICE.map((extra) =>
          this.normalizeExtraService(extra),
        ).filter((extra): extra is ShippingExtraService => extra !== null)
      : [];

    return {
      serviceCode,
      serviceName,
      fee: item.GIA_CUOC,
      estimatedTime:
        typeof item.THOI_GIAN === 'string' ? item.THOI_GIAN.trim() : '',
      exchangeWeight: this.finiteOrZero(item.EXCHANGE_WEIGHT),
      extraServices,
    };
  }

  private normalizeExtraService(
    item: ViettelPostExtraService,
  ): ShippingExtraService | null {
    if (!item || typeof item !== 'object') {
      return null;
    }

    const serviceCode =
      typeof item.SERVICE_CODE === 'string' ? item.SERVICE_CODE.trim() : '';
    const serviceName =
      typeof item.SERVICE_NAME === 'string' ? item.SERVICE_NAME.trim() : '';
    if (!serviceCode || !serviceName) {
      return null;
    }

    return {
      serviceCode,
      serviceName,
      description:
        typeof item.DESCRIPTION === 'string' ? item.DESCRIPTION.trim() : null,
    };
  }

  private finiteOrNull(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private finiteOrZero(value: unknown): number {
    return typeof value === 'number' && Number.isFinite(value) ? value : 0;
  }
}
