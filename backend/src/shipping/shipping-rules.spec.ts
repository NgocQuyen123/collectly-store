import {
  pickFreeShippingRule,
  type FreeShippingRuleLike,
} from './free-shipping';
import {
  DEFAULT_FALLBACK_FEES,
  fallbackShippingFee,
  regionOf,
} from './shipping-regions';

const rule = (
  override: Partial<FreeShippingRuleLike>,
): FreeShippingRuleLike => ({
  _id: { toString: () => override.name ?? 'r' },
  name: 'r',
  areas: [{ provinceId: 1 }],
  minOrderValue: 0,
  isActive: true,
  ...override,
});
const now = new Date('2026-12-09T10:00:00Z');

describe('pickFreeShippingRule', () => {
  it('prefers the ward-level rule over a province-level rule', () => {
    const match = pickFreeShippingRule(
      [
        rule({ name: 'province' }),
        rule({
          name: 'ward',
          areas: [{ provinceId: 1, wardIds: [10] }],
          maxDiscount: 5_000,
        }),
      ],
      {
        provinceId: 1,
        wardId: 10,
        subtotal: 100_000,
        shippingFee: 30_000,
        now,
      },
    );
    expect(match).toMatchObject({
      ruleName: 'ward',
      discount: 5_000,
      level: 'ward',
    });
  });

  it('picks the larger discount on the same level', () => {
    const match = pickFreeShippingRule(
      [rule({ name: 'small', maxDiscount: 10_000 }), rule({ name: 'full' })],
      { provinceId: 1, subtotal: 100_000, shippingFee: 30_000, now },
    );
    expect(match).toMatchObject({ ruleName: 'full', discount: 30_000 });
  });

  it('ignores expired, inactive, out-of-area and below-minimum rules', () => {
    expect(
      pickFreeShippingRule(
        [
          rule({ endsAt: new Date('2026-12-01') }),
          rule({ isActive: false }),
          rule({ areas: [{ provinceId: 2 }] }),
          rule({ minOrderValue: 500_000 }),
        ],
        { provinceId: 1, subtotal: 100_000, shippingFee: 30_000, now },
      ),
    ).toBeNull();
  });
});

describe('fallbackShippingFee', () => {
  it('classifies regions by province name', () => {
    expect(regionOf('Thành phố Hà Nội')).toBe('north');
    expect(regionOf('Đà Nẵng')).toBe('central');
    expect(regionOf('TP. Hồ Chí Minh')).toBe('south');
  });

  it('charges intra-province, intra-region and inter-region rates plus weight steps', () => {
    const hanoi = { provinceId: 1, provinceName: 'Hà Nội' };
    expect(fallbackShippingFee(DEFAULT_FALLBACK_FEES, hanoi, hanoi, 400)).toBe(
      22_000,
    );
    expect(
      fallbackShippingFee(
        DEFAULT_FALLBACK_FEES,
        hanoi,
        { provinceId: 2, provinceName: 'Hải Phòng' },
        400,
      ),
    ).toBe(30_000);
    expect(
      fallbackShippingFee(
        DEFAULT_FALLBACK_FEES,
        hanoi,
        { provinceId: 3, provinceName: 'Cần Thơ' },
        1_200,
      ),
    ).toBe(48_000);
  });
});
