/** Chọn quy tắc miễn phí vận chuyển phù hợp nhất cho một địa chỉ (UC30) — hàm thuần. */

export type FreeShippingArea = {
  provinceId: number;
  provinceName?: string;
  wardIds?: number[];
  wardNames?: string[];
};

export type FreeShippingRuleLike = {
  _id: { toString(): string };
  name: string;
  areas: FreeShippingArea[];
  minOrderValue?: number;
  /** Trống = miễn phí toàn bộ phí ship. */
  maxDiscount?: number | null;
  startsAt?: Date | null;
  endsAt?: Date | null;
  isActive: boolean;
};

export type FreeShippingMatch = {
  ruleId: string;
  ruleName: string;
  discount: number;
  level: 'ward' | 'province';
};

/** Cấp khớp: phường/xã (cụ thể hơn) hoặc tỉnh/thành; null nếu không khớp. */
export function matchLevel(
  rule: FreeShippingRuleLike,
  provinceId?: number,
  wardId?: number,
) {
  let level: 'ward' | 'province' | null = null;
  for (const area of rule.areas) {
    if (!provinceId || area.provinceId !== provinceId) continue;
    if (area.wardIds?.length) {
      if (wardId && area.wardIds.includes(wardId)) return 'ward' as const;
    } else {
      level = 'province';
    }
  }
  return level;
}

/**
 * Quy tắc đang áp dụng, trong thời hạn, đạt giá trị tối thiểu và khớp khu vực.
 * Nhiều quy tắc cùng khớp: ưu tiên cấp phường/xã, rồi tới quy tắc giảm nhiều hơn (UC30 5a).
 * Quy tắc hết hạn tự ngừng áp dụng (5b).
 */
export function pickFreeShippingRule(
  rules: FreeShippingRuleLike[],
  context: {
    provinceId?: number;
    wardId?: number;
    subtotal: number;
    shippingFee: number;
    now: Date;
  },
): FreeShippingMatch | null {
  const candidates: FreeShippingMatch[] = [];
  for (const rule of rules) {
    if (!rule.isActive) continue;
    if (rule.startsAt && context.now < rule.startsAt) continue;
    if (rule.endsAt && context.now > rule.endsAt) continue;
    if (context.subtotal < (rule.minOrderValue ?? 0)) continue;
    const level = matchLevel(rule, context.provinceId, context.wardId);
    if (!level) continue;
    const discount = rule.maxDiscount
      ? Math.min(context.shippingFee, rule.maxDiscount)
      : context.shippingFee;
    candidates.push({
      ruleId: rule._id.toString(),
      ruleName: rule.name,
      discount,
      level,
    });
  }
  candidates.sort((a, b) =>
    a.level === b.level ? b.discount - a.discount : a.level === 'ward' ? -1 : 1,
  );
  return candidates[0] ?? null;
}
