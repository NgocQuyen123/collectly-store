import { BadRequestException, Injectable } from '@nestjs/common';
import { ShippingService } from '../shipping/shipping.service';
import {
  OrderShippingAddressDto,
  OrderShippingOptionDto,
} from './dto/order-input.dto';
import { OrderShippingInfo } from './schemas/order.schema';

export type ShippingQuoteResult = {
  shippingFee: number;
  shippingInfo?: OrderShippingInfo;
  resolvedIds?: { provinceId?: number; districtId?: number; wardId?: number };
};

/**
 * Tính lại phí vận chuyển phía server khi tạo đơn (không tin số client gửi lên).
 * Dùng tra cứu theo ID khi đủ tỉnh/huyện/xã + mã dịch vụ, ngược lại dùng tra cứu theo địa chỉ (NLP).
 */
@Injectable()
export class OrderShippingQuoteService {
  constructor(private readonly shippingService: ShippingService) {}

  async resolve(
    shippingDto: OrderShippingOptionDto | undefined,
    shippingAddress: OrderShippingAddressDto,
    subtotal: number,
    totalQuantity: number,
    paymentMethod: 'bank' | 'cod',
  ): Promise<ShippingQuoteResult> {
    if (!shippingDto) {
      return { shippingFee: 0 };
    }

    const productWeight =
      shippingDto.productWeight ?? Math.max(100, totalQuantity * 300);
    const moneyCollection = paymentMethod === 'cod' ? subtotal : 0;
    const receiverProvince =
      shippingDto.receiverProvince ?? shippingAddress.provinceId;
    const receiverDistrict =
      shippingDto.receiverDistrict ?? shippingAddress.districtId;
    const receiverWard = shippingDto.receiverWard ?? shippingAddress.wardId;
    const orderService = shippingDto.orderService?.trim();
    const orderServiceAdd = shippingDto.orderServiceAdd?.trim() || '';

    const canUseIds = Boolean(
      receiverProvince && receiverDistrict && receiverWard && orderService,
    );
    if (shippingDto.mode === 'ids' && !canUseIds) {
      throw new BadRequestException(
        'Thiếu thông tin tỉnh/huyện/xã hoặc mã dịch vụ để tính cước theo ID',
      );
    }

    if (
      shippingDto.mode === 'ids' ||
      (shippingDto.mode !== 'nlp' && canUseIds)
    ) {
      const quote = await this.shippingService.calculatePriceByIds({
        senderProvince: shippingDto.senderProvince,
        senderDistrict: shippingDto.senderDistrict,
        senderWard: shippingDto.senderWard,
        receiverProvince: receiverProvince!,
        receiverDistrict: receiverDistrict!,
        receiverWard: receiverWard!,
        productType: shippingDto.productType ?? 'HH',
        productWeight,
        productPrice: subtotal,
        moneyCollection,
        nationalType: shippingDto.nationalType ?? 1,
        productLength: shippingDto.productLength ?? 0,
        productWidth: shippingDto.productWidth ?? 0,
        productHeight: shippingDto.productHeight ?? 0,
        orderService: orderService!,
        orderServiceAdd,
      });

      return {
        shippingFee: quote.moneyTotal,
        shippingInfo: {
          provider: 'viettelpost',
          serviceCode: orderService!,
          serviceName: shippingDto.serviceName?.trim() || orderService!,
          orderServiceAdd: orderServiceAdd || undefined,
          productWeight,
          provinceId: receiverProvince,
          districtId: receiverDistrict,
          wardId: receiverWard,
          moneyCollectionFee: quote.moneyCollectionFee,
          moneyVat: quote.moneyVat,
          kpiHt: quote.kpiHt,
        },
        resolvedIds: {
          provinceId: receiverProvince,
          districtId: receiverDistrict,
          wardId: receiverWard,
        },
      };
    }

    const estimate = await this.shippingService.calculatePrices({
      senderAddress: shippingDto.senderAddress,
      receiverAddress: shippingAddress.detail,
      receiverProvince,
      productType: shippingDto.productType ?? 'HH',
      productWeight,
      productPrice: subtotal,
      moneyCollection,
      productLength: shippingDto.productLength ?? 0,
      productWidth: shippingDto.productWidth ?? 0,
      productHeight: shippingDto.productHeight ?? 0,
      type: shippingDto.nationalType ?? 1,
    });

    if (estimate.services.length === 0) {
      throw new BadRequestException(
        'Không tìm thấy dịch vụ vận chuyển ViettelPost phù hợp cho địa chỉ này',
      );
    }

    const selected = orderService
      ? estimate.services.find(
          (service) =>
            service.serviceCode.toUpperCase() === orderService.toUpperCase(),
        )
      : [...estimate.services].sort((a, b) => a.fee - b.fee)[0];

    if (!selected) {
      throw new BadRequestException(
        `Dịch vụ vận chuyển ${orderService} không khả dụng cho địa chỉ đã chọn`,
      );
    }

    const resolvedProvince =
      estimate.receiverAddress?.provinceId ?? receiverProvince;
    const resolvedDistrict =
      estimate.receiverAddress?.districtId ?? receiverDistrict;
    const resolvedWard = estimate.receiverAddress?.wardId ?? receiverWard;

    return {
      shippingFee: selected.fee,
      shippingInfo: {
        provider: 'viettelpost',
        serviceCode: selected.serviceCode,
        serviceName: selected.serviceName,
        orderServiceAdd: orderServiceAdd || undefined,
        estimatedTime: selected.estimatedTime,
        productWeight,
        provinceId: resolvedProvince,
        districtId: resolvedDistrict,
        wardId: resolvedWard,
      },
      resolvedIds: {
        provinceId: resolvedProvince,
        districtId: resolvedDistrict,
        wardId: resolvedWard,
      },
    };
  }
}
