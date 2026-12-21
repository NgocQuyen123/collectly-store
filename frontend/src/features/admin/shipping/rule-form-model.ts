import { toDateInput } from "@/lib/format";
import type { RuleArea, ShippingRule, ShippingRuleInput } from "./types";

export type RuleFormState = {
  name: string;
  areas: RuleArea[];
  minOrderValue: number;
  maxDiscount: number;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

export function ruleToForm(rule: ShippingRule | null): RuleFormState {
  return {
    name: rule?.name ?? "",
    areas: rule?.areas ?? [],
    minOrderValue: rule?.minOrderValue ?? 0,
    maxDiscount: rule?.maxDiscount ?? 0,
    startsAt: rule?.startsAt ? toDateInput(new Date(rule.startsAt)) : "",
    endsAt: rule?.endsAt ? toDateInput(new Date(rule.endsAt)) : "",
    isActive: rule?.isActive ?? true,
  };
}

/** Kiểm tra phía client; trả lỗi tiếng Việt hoặc null. */
export function validateRule(form: RuleFormState): string | null {
  if (!form.name.trim()) return "Vui lòng nhập tên chương trình.";
  if (form.areas.length === 0) return "Vui lòng chọn ít nhất một khu vực.";
  if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) return "Ngày kết thúc phải sau ngày bắt đầu.";
  return null;
}

export function formToRuleInput(form: RuleFormState): ShippingRuleInput {
  return {
    name: form.name.trim(),
    areas: form.areas,
    minOrderValue: Math.max(0, Math.round(form.minOrderValue)),
    maxDiscount: form.maxDiscount > 0 ? Math.round(form.maxDiscount) : null,
    startsAt: form.startsAt ? new Date(`${form.startsAt}T00:00:00`).toISOString() : null,
    endsAt: form.endsAt ? new Date(`${form.endsAt}T23:59:59`).toISOString() : null,
    isActive: form.isActive,
  };
}

export const describeAreas = (areas: RuleArea[]) =>
  areas
    .map((area) => (area.wardIds.length ? `${area.provinceName} (${area.wardIds.length} phường/xã)` : `${area.provinceName} (toàn tỉnh)`))
    .join(", ");

export function ruleState(rule: ShippingRule, now = new Date()): { text: string; tone: "green" | "gray" | "yellow" } {
  if (!rule.isActive) return { text: "Tạm dừng", tone: "gray" };
  if (rule.startsAt && new Date(rule.startsAt) > now) return { text: "Sắp diễn ra", tone: "yellow" };
  if (rule.endsAt && new Date(rule.endsAt) < now) return { text: "Đã kết thúc", tone: "gray" };
  return { text: "Đang áp dụng", tone: "green" };
}
