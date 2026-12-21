import { computeDiscount, evaluateCoupon } from './coupon-rules';

describe('coupon-rules', () => {
  const now = new Date('2026-12-09T10:00:00Z');
  const base = {
    type: 'percent' as const,
    value: 10,
    minOrderValue: 0,
    perUserLimit: 1,
    usedCount: 0,
    isActive: true,
  };

  it('computes percent discount with a cap', () => {
    expect(
      computeDiscount(
        { type: 'percent', value: 10, maxDiscount: 50_000 },
        1_000_000,
      ),
    ).toBe(50_000);
    expect(computeDiscount({ type: 'percent', value: 10 }, 199_999)).toBe(
      19_999,
    );
  });

  it('never discounts more than the subtotal', () => {
    expect(computeDiscount({ type: 'fixed', value: 500_000 }, 300_000)).toBe(
      300_000,
    );
  });

  it('accepts a valid coupon', () => {
    expect(
      evaluateCoupon(base, { now, subtotal: 200_000, userUsageCount: 0 }),
    ).toEqual({ ok: true, discount: 20_000 });
  });

  it.each([
    [{ endsAt: new Date('2026-12-01') }, 'hết hạn'],
    [{ startsAt: new Date('2026-12-31') }, 'chưa đến'],
    [{ totalLimit: 5, usedCount: 5 }, 'hết lượt sử dụng'],
    [{ minOrderValue: 500_000 }, 'tối thiểu'],
    [{ isActive: false }, 'tạm dừng'],
  ])('rejects %p with a specific reason', (override, reason) => {
    const result = evaluateCoupon(
      { ...base, ...override },
      { now, subtotal: 200_000, userUsageCount: 0 },
    );
    expect(result.ok).toBe(false);
    expect(!result.ok && result.reason).toContain(reason);
  });

  it('rejects when the user used up their quota', () => {
    const result = evaluateCoupon(base, {
      now,
      subtotal: 200_000,
      userUsageCount: 1,
    });
    expect(!result.ok && result.reason).toContain('Bạn đã dùng hết lượt');
  });
});
