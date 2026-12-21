import { ConflictException, Injectable } from '@nestjs/common';
import { CouponsService } from '../coupons/coupons.service';
import { ShippingRulesService } from '../shipping/shipping-rules.service';
import { ShippingSettingsService } from '../shipping/shipping-settings.service';
import { OrderItemDto, OrderShippingAddressDto } from './dto/order-input.dto';
import { OrderItemsService, type OrderItemsQuote } from './order-items.service';
import {
  OrderShippingQuoteService,
  type ShippingQuoteResult,
} from './order-shipping-quote.service';
import type { PaymentMethod } from './orders.types';

export type PricingInput = {
  items: OrderItemDto[];
  shippingAddress?: OrderShippingAddressDto;
  paymentMethod?: PaymentMethod;
  serviceCode?: string;
  couponCode?: string;
};

export type OrderPricing = OrderItemsQuote & {
  coupon: { code: string; discount: number; error?: string } | null;
  discount: number;
  shipping: ShippingQuoteResult;
  shippingFeeOriginal: number;
  shippingDiscount: number;
  shippingFee: number;
  shippingRule: { id: string; name: string } | null;
  total: number;
};

/** Tính tiền đơn (UC14 bước 4): tạm tính, mã giảm giá, phí ship ViettelPost/dự phòng, miễn phí vận chuyển. */
@Injectable()
export class OrderPricingService {
  constructor(
    private readonly orderItems: OrderItemsService,
    private readonly shippingQuote: OrderShippingQuoteService,
    private readonly shippingRules: ShippingRulesService,
    private readonly shippingSettings: ShippingSettingsService,
    private readonly coupons: CouponsService,
  ) {}

  async quote(input: PricingInput, userId: string): Promise<OrderPricing> {
    const items = await this.buildItems(input.items);

    const coupon = input.couponCode?.trim()
      ? await this.coupons.quote(input.couponCode, userId, items.subtotal)
      : null;
    const discount =
      coupon && !coupon.error ? Math.min(coupon.discount, items.subtotal) : 0;
    const goodsTotal = items.subtotal - discount;

    const shipping = await this.shippingFor(input.shippingAddress, {
      serviceCode: input.serviceCode,
      subtotal: items.subtotal,
      goodsTotal,
      paymentMethod: input.paymentMethod,
      weight: items.totalWeight,
    });
    const total = goodsTotal + shipping.shippingFee;
    if (!Number.isSafeInteger(total))
      throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');

    return { ...items, coupon, discount, ...shipping, total };
  }

  /** Dựng dòng hàng theo giá hiện tại (kiểm tồn kho), khối lượng thiếu lấy mặc định của cửa hàng. */
  async buildItems(items: OrderItemDto[]) {
    return this.orderItems.build(items, await this.defaultWeight());
  }

  /** Khối lượng mặc định (gram) cho sản phẩm chưa khai báo khối lượng. */
  async defaultWeight() {
    const { defaultWeight } = await this.shippingSettings.getDefaults();
    return defaultWeight;
  }

  /** Phí ship tới một địa chỉ (ViettelPost/dự phòng) sau khi áp quy tắc miễn phí vận chuyển. */
  async shippingFor(
    address: OrderShippingAddressDto | undefined,
    context: {
      serviceCode?: string;
      subtotal: number;
      goodsTotal: number;
      paymentMethod?: PaymentMethod;
      weight: number;
    },
  ) {
    const shipping = await this.shippingQuote.resolve(address, {
      serviceCode: context.serviceCode,
      subtotal: context.subtotal,
      moneyCollection: context.paymentMethod === 'cod' ? context.goodsTotal : 0,
      weight: context.weight,
    });
    const rule =
      shipping.fee > 0
        ? await this.shippingRules.findBest({
            provinceId: shipping.resolvedIds?.provinceId ?? address?.provinceId,
            wardId: shipping.resolvedIds?.wardId ?? address?.wardId,
            subtotal: context.subtotal,
            shippingFee: shipping.fee,
          })
        : null;
    const shippingDiscount = rule ? Math.min(rule.discount, shipping.fee) : 0;
    return {
      shipping,
      shippingFeeOriginal: shipping.fee,
      shippingDiscount,
      shippingFee: shipping.fee - shippingDiscount,
      shippingRule: rule ? { id: rule.ruleId, name: rule.ruleName } : null,
    };
  }
}
