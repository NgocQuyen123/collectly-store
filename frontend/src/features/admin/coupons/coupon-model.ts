import { formatDate, money, toDateInput } from "@/lib/format";
import type { Coupon, CouponInput, CouponType } from "./types";

export type CouponForm = {
  code: string;
  description: string;
  type: CouponType;
  value: number;
  maxDiscount: number;
  minOrderValue: number;
  startsAt: string;
  endsAt: string;
  totalLimit: number;
  perUserLimit: number;
  isActive: boolean;
};

export function couponToForm(coupon: Coupon | null): CouponForm {
  return {
    code: coupon?.code ?? "",
    description: coupon?.description ?? "",
    type: coupon?.type ?? "percent",
    value: coupon?.value ?? 10,
    maxDiscount: coupon?.maxDiscount ?? 0,
    minOrderValue: coupon?.minOrderValue ?? 0,
    startsAt: coupon?.startsAt ? toDateInput(new Date(coupon.startsAt)) : "",
    endsAt: coupon?.endsAt ? toDateInput(new Date(coupon.endsAt)) : "",
    totalLimit: coupon?.totalLimit ?? 0,
    perUserLimit: coupon?.perUserLimit ?? 1,
    isActive: coupon?.isActive ?? true,
  };
}

export function validateCoupon(form: CouponForm): string | null {
  if (!/^[A-Za-z0-9_-]{3,30}$/.test(form.code.trim())) return "Mã chỉ gồm 3–30 ký tự chữ, số, - hoặc _.";
  if (!Number.isInteger(form.value) || form.value < 1) return "Giá trị giảm phải là số nguyên dương.";
  if (form.type === "percent" && form.value > 100) return "Giảm theo phần trăm tối đa 100%.";
  if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) return "Ngày kết thúc phải sau ngày bắt đầu.";
  if (form.perUserLimit < 1) return "Mỗi khách dùng tối thiểu 1 lần.";
  return null;
}

export function formToCouponInput(form: CouponForm): CouponInput {
  return {
    code: form.code.trim().toUpperCase(),
    description: form.description.trim(),
    type: form.type,
    value: Math.round(form.value),
    maxDiscount: form.type === "percent" && form.maxDiscount > 0 ? Math.round(form.maxDiscount) : null,
    minOrderValue: Math.max(0, Math.round(form.minOrderValue)),
    startsAt: form.startsAt ? new Date(`${form.startsAt}T00:00:00`).toISOString() : null,
    endsAt: form.endsAt ? new Date(`${form.endsAt}T23:59:59`).toISOString() : null,
    totalLimit: form.totalLimit > 0 ? Math.round(form.totalLimit) : null,
    perUserLimit: Math.max(1, Math.round(form.perUserLimit)),
    isActive: form.isActive,
  };
}

export const describeDiscount = (coupon: Coupon) =>
  coupon.type === "percent"
    ? `${coupon.value}%${coupon.maxDiscount ? ` (tối đa ${money.format(coupon.maxDiscount)})` : ""}`
    : money.format(coupon.value);

export function couponState(coupon: Coupon, now = new Date()): { text: string; tone: "green" | "gray" | "yellow" | "red" } {
  if (!coupon.isActive) return { text: "Tạm dừng", tone: "gray" };
  if (coupon.startsAt && new Date(coupon.startsAt) > now) return { text: `Bắt đầu ${formatDate(coupon.startsAt)}`, tone: "yellow" };
  if (coupon.endsAt && new Date(coupon.endsAt) < now) return { text: "Hết hạn", tone: "red" };
  if (coupon.totalLimit && coupon.usedCount >= coupon.totalLimit) return { text: "Hết lượt", tone: "red" };
  return { text: "Đang chạy", tone: "green" };
}
