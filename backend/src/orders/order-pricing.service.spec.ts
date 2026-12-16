import type { CouponsService } from '../coupons/coupons.service';
import type { ShippingRulesService } from '../shipping/shipping-rules.service';
import type { ShippingSettingsService } from '../shipping/shipping-settings.service';
import type { ShippingService } from '../shipping/shipping.service';
import type { ProductsService } from '../products/products.service';
import { OrderItemsService } from './order-items.service';
import { OrderPricingService } from './order-pricing.service';
import { OrderShippingQuoteService } from './order-shipping-quote.service';

jest.mock('../coupons/coupons.service', () => ({
  CouponsService: class CouponsService {},
}));
jest.mock('../shipping/shipping-rules.service', () => ({
  ShippingRulesService: class ShippingRulesService {},
}));
jest.mock('../shipping/shipping-settings.service', () => ({
  ShippingSettingsService: class ShippingSettingsService {},
}));
jest.mock('../shipping/shipping.service', () => ({
  ShippingService: class ShippingService {},
}));
jest.mock('../products/products.service', () => ({
  ProductsService: class ProductsService {},
}));

describe('OrderPricingService', () => {
  const productId = '507f1f77bcf86cd799439011';
  const userId = '507f1f77bcf86cd799439022';
  const address = {
    receiver: 'A',
    phone: '0901234567',
    detail: '1 Lê Lợi',
    provinceId: 1,
    provinceName: 'Hà Nội',
    districtId: 12,
    wardId: 49,
  };

  function setup() {
    const products = {
      findActiveByIds: jest.fn().mockResolvedValue([
        {
          _id: { toString: () => productId },
          name: 'iPhone 16',
          weight: 400,
          variants: [
            {
              sku: 'IP16',
              price: 20_000_000,
              stock: 3,
              color: { name: 'Đen', images: [] },
            },
          ],
        },
      ]),
    };
    const shipping = {
      calculatePriceByIds: jest.fn(),
      calculatePrices: jest.fn(),
    };
    const settings = {
      getDefaults: jest.fn().mockResolvedValue({
        defaultServiceCode: 'VCN',
        payer: 1,
        defaultWeight: 500,
        fallbackFees: {
          intraProvince: 22_000,
          intraRegion: 30_000,
          interRegion: 38_000,
          extraPer500g: 5_000,
        },
      }),
      getSender: jest
        .fn()
        .mockResolvedValue({ provinceId: 1, provinceName: 'Hà Nội' }),
    };
    const rules = { findBest: jest.fn().mockResolvedValue(null) };
    const coupons = { quote: jest.fn() };
    const service = new OrderPricingService(
      new OrderItemsService(products as unknown as ProductsService),
      new OrderShippingQuoteService(
        shipping as unknown as ShippingService,
        settings as unknown as ShippingSettingsService,
      ),
      rules as unknown as ShippingRulesService,
      settings as unknown as ShippingSettingsService,
      coupons as unknown as CouponsService,
    );
    return { service, shipping, rules, coupons };
  }

  it('applies coupon, ViettelPost fee and free-shipping rule', async () => {
    const { service, shipping, rules, coupons } = setup();
    shipping.calculatePriceByIds.mockResolvedValue({
      moneyTotal: 35_000,
      moneyCollectionFee: 0,
      moneyVat: 0,
      kpiHt: 24,
    });
    coupons.quote.mockResolvedValue({ code: 'SALE', discount: 1_000_000 });
    rules.findBest.mockResolvedValue({
      ruleId: 'r1',
      ruleName: 'Freeship HN',
      discount: 35_000,
      level: 'province',
    });

    const result = await service.quote(
      {
        items: [{ productId, sku: 'IP16', quantity: 2 }],
        shippingAddress: address,
        paymentMethod: 'bank',
        couponCode: 'sale',
      },
      userId,
    );

    expect(shipping.calculatePriceByIds).toHaveBeenCalledWith(
      expect.objectContaining({
        productWeight: 800,
        moneyCollection: 0,
        orderService: 'VCN',
      }),
    );
    expect(result.subtotal).toBe(40_000_000);
    expect(result.discount).toBe(1_000_000);
    expect(result.shippingFeeOriginal).toBe(35_000);
    expect(result.shippingFee).toBe(0);
    expect(result.total).toBe(39_000_000);
  });

  it('falls back to regional fee when ViettelPost fails', async () => {
    const { service, shipping } = setup();
    shipping.calculatePriceByIds.mockRejectedValue(new Error('timeout'));

    const result = await service.quote(
      {
        items: [{ productId, sku: 'IP16', quantity: 3 }],
        shippingAddress: address,
        paymentMethod: 'cod',
      },
      userId,
    );

    // 1.200g nội tỉnh: 22.000 + 2 bậc × 5.000.
    expect(result.shipping.source).toBe('fallback');
    expect(result.shippingFee).toBe(32_000);
    expect(result.total).toBe(60_032_000);
  });

  it('keeps coupon errors without discount', async () => {
    const { service, coupons } = setup();
    coupons.quote.mockResolvedValue({
      code: 'OLD',
      discount: 0,
      error: 'Mã giảm giá đã hết hạn.',
    });
    const result = await service.quote(
      { items: [{ productId, sku: 'IP16', quantity: 1 }], couponCode: 'OLD' },
      userId,
    );
    expect(result.discount).toBe(0);
    expect(result.coupon?.error).toBe('Mã giảm giá đã hết hạn.');
    expect(result.shippingFee).toBe(0);
  });

  it('rejects quantity above stock', async () => {
    const { service } = setup();
    await expect(
      service.quote(
        { items: [{ productId, sku: 'IP16', quantity: 4 }] },
        userId,
      ),
    ).rejects.toThrow('chỉ còn 3');
  });
});
