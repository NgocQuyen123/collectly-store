/** Luật kiểm tra mã giảm giá (UC13) — hàm thuần, không phụ thuộc Nest/DB. */

export type CouponRuleInput = {
  type: 'percent' | 'fixed';
  value: number;
  maxDiscount?: number | null;
  minOrderValue?: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
  totalLimit?: number | null;
  perUserLimit?: number;
  usedCount?: number;
  isActive?: boolean;
};

export type CouponEvaluation =
  { ok: true; discount: number } | { ok: false; reason: string };

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

export function evaluateCoupon(
  coupon: CouponRuleInput,
  context: { now: Date; subtotal: number; userUsageCount: number },
): CouponEvaluation {
  if (coupon.isActive === false)
    return { ok: false, reason: 'Mã giảm giá đang tạm dừng.' };
  if (coupon.startsAt && context.now < coupon.startsAt)
    return { ok: false, reason: 'Mã giảm giá chưa đến thời gian áp dụng.' };
  if (coupon.endsAt && context.now > coupon.endsAt)
    return { ok: false, reason: 'Mã giảm giá đã hết hạn.' };
  if (coupon.totalLimit && (coupon.usedCount ?? 0) >= coupon.totalLimit)
    return { ok: false, reason: 'Mã giảm giá đã hết lượt sử dụng.' };
  if (context.userUsageCount >= (coupon.perUserLimit ?? 1))
    return { ok: false, reason: 'Bạn đã dùng hết lượt của mã giảm giá này.' };
  const minOrder = coupon.minOrderValue ?? 0;
  if (context.subtotal < minOrder)
    return {
      ok: false,
      reason: `Đơn hàng chưa đạt giá trị tối thiểu ${money(minOrder)}.`,
    };
  return { ok: true, discount: computeDiscount(coupon, context.subtotal) };
}

/** Số tiền giảm (số nguyên VND, không vượt tạm tính). */
export function computeDiscount(
  coupon: Pick<CouponRuleInput, 'type' | 'value' | 'maxDiscount'>,
  subtotal: number,
) {
  let discount =
    coupon.type === 'percent'
      ? Math.floor((subtotal * Math.min(coupon.value, 100)) / 100)
      : Math.floor(coupon.value);
  if (coupon.type === 'percent' && coupon.maxDiscount)
    discount = Math.min(discount, coupon.maxDiscount);
  return Math.max(0, Math.min(discount, subtotal));
}
