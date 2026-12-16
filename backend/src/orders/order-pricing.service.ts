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
    const { defaultWeight } = await this.shippingSettings.getDefaults();
    const items = await this.orderItems.build(input.items, defaultWeight);

    const coupon = input.couponCode?.trim()
      ? await this.coupons.quote(input.couponCode, userId, items.subtotal)
      : null;
    const discount =
      coupon && !coupon.error ? Math.min(coupon.discount, items.subtotal) : 0;
    const goodsTotal = items.subtotal - discount;

    const shipping = await this.shippingQuote.resolve(input.shippingAddress, {
      serviceCode: input.serviceCode,
      subtotal: items.subtotal,
      moneyCollection: input.paymentMethod === 'cod' ? goodsTotal : 0,
      weight: items.totalWeight,
    });
    const rule =
      shipping.fee > 0
        ? await this.shippingRules.findBest({
            provinceId:
              shipping.resolvedIds?.provinceId ??
              input.shippingAddress?.provinceId,
            wardId:
              shipping.resolvedIds?.wardId ?? input.shippingAddress?.wardId,
            subtotal: items.subtotal,
            shippingFee: shipping.fee,
          })
        : null;
    const shippingDiscount = rule ? Math.min(rule.discount, shipping.fee) : 0;
    const shippingFee = shipping.fee - shippingDiscount;
    const total = goodsTotal + shippingFee;
    if (!Number.isSafeInteger(total))
      throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');

    return {
      ...items,
      coupon,
      discount,
      shipping,
      shippingFeeOriginal: shipping.fee,
      shippingDiscount,
      shippingFee,
      shippingRule: rule ? { id: rule.ruleId, name: rule.ruleName } : null,
      total,
    };
  }
}
