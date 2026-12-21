import { Injectable, Logger } from '@nestjs/common';
import { fallbackShippingFee } from '../shipping/shipping-regions';
import { ShippingSettingsService } from '../shipping/shipping-settings.service';
import { ShippingService } from '../shipping/shipping.service';
import { OrderShippingAddressDto } from './dto/order-input.dto';
import { OrderShippingInfo } from './schemas/order.schema';

export type ShippingQuoteResult = {
  fee: number;
  source: 'viettelpost' | 'fallback' | 'none';
  shippingInfo?: OrderShippingInfo;
  resolvedIds?: { provinceId?: number; districtId?: number; wardId?: number };
};

export type ShippingQuoteContext = {
  serviceCode?: string;
  subtotal: number;
  moneyCollection: number;
  weight: number;
};

/**
 * Tính phí vận chuyển phía server (không tin số client gửi lên).
 * Theo ID khi đủ tỉnh/huyện/xã, ngược lại tra theo địa chỉ (NLP).
 * ViettelPost lỗi/không phản hồi → phí dự phòng theo vùng (UC14 4a).
 */
@Injectable()
export class OrderShippingQuoteService {
  private readonly logger = new Logger(OrderShippingQuoteService.name);

  constructor(
    private readonly shipping: ShippingService,
    private readonly settings: ShippingSettingsService,
  ) {}

  async resolve(
    address: OrderShippingAddressDto | undefined,
    context: ShippingQuoteContext,
  ): Promise<ShippingQuoteResult> {
    if (!address) return { fee: 0, source: 'none' };
    const defaults = await this.settings.getDefaults();
    const serviceCode =
      context.serviceCode?.trim() || defaults.defaultServiceCode;
    try {
      return await this.fromViettelPost(address, { ...context, serviceCode });
    } catch (error) {
      this.logger.warn(
        `ViettelPost quote failed, using fallback fee: ${error instanceof Error ? error.message : String(error)}`,
      );
      const sender = await this.settings.getSender();
      const fee = fallbackShippingFee(
        defaults.fallbackFees,
        { provinceId: sender.provinceId, provinceName: sender.provinceName },
        { provinceId: address.provinceId, provinceName: address.provinceName },
        context.weight,
      );
      return {
        fee,
        source: 'fallback',
        shippingInfo: {
          provider: 'viettelpost',
          serviceCode,
          serviceName: 'Phí vận chuyển tạm tính',
          productWeight: context.weight,
          provinceId: address.provinceId,
          districtId: address.districtId,
          wardId: address.wardId,
        },
      };
    }
  }

  private async fromViettelPost(
    address: OrderShippingAddressDto,
    context: ShippingQuoteContext & { serviceCode: string },
  ): Promise<ShippingQuoteResult> {
    const { provinceId, districtId, wardId } = address;
    if (provinceId && districtId && wardId) {
      const quote = await this.shipping.calculatePriceByIds({
        receiverProvince: provinceId,
        receiverDistrict: districtId,
        receiverWard: wardId,
        productType: 'HH',
        productWeight: context.weight,
        productPrice: context.subtotal,
        moneyCollection: context.moneyCollection,
        nationalType: 1,
        orderService: context.serviceCode,
        orderServiceAdd: '',
      });
      return {
        fee: quote.moneyTotal,
        source: 'viettelpost',
        shippingInfo: {
          provider: 'viettelpost',
          serviceCode: context.serviceCode,
          serviceName: context.serviceCode,
          productWeight: context.weight,
          provinceId,
          districtId,
          wardId,
          moneyCollectionFee: quote.moneyCollectionFee,
          moneyVat: quote.moneyVat,
          kpiHt: quote.kpiHt,
        },
        resolvedIds: { provinceId, districtId, wardId },
      };
    }

    const fullAddress = [address.detail, address.wardName, address.provinceName]
      .filter(Boolean)
      .join(', ');
    const estimate = await this.shipping.calculatePrices({
      receiverAddress: fullAddress,
      receiverProvince: provinceId,
      productType: 'HH',
      productWeight: context.weight,
      productPrice: context.subtotal,
      moneyCollection: context.moneyCollection,
      type: 1,
    });
    const selected =
      estimate.services.find(
        (service) =>
          service.serviceCode.toUpperCase() ===
          context.serviceCode.toUpperCase(),
      ) ?? [...estimate.services].sort((a, b) => a.fee - b.fee)[0];
    if (!selected) throw new Error('Không có dịch vụ ViettelPost phù hợp');
    const resolved = {
      provinceId: estimate.receiverAddress?.provinceId ?? provinceId,
      districtId: estimate.receiverAddress?.districtId ?? districtId,
      wardId: estimate.receiverAddress?.wardId ?? wardId,
    };
    return {
      fee: selected.fee,
      source: 'viettelpost',
      shippingInfo: {
        provider: 'viettelpost',
        serviceCode: selected.serviceCode,
        serviceName: selected.serviceName,
        estimatedTime: selected.estimatedTime,
        productWeight: context.weight,
        ...resolved,
      },
      resolvedIds: resolved,
    };
  }
}
