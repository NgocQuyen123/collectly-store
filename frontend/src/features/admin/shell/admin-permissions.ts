import type { SessionUser } from "@/lib/auth-storage";

/** Quyền của nhân viên — khớp `STAFF_PERMISSIONS` ở backend (common/auth/permissions.ts). */
export const STAFF_PERMISSIONS = [
  { value: "products", label: "Sản phẩm, danh mục, thương hiệu" },
  { value: "inventory", label: "Tồn kho" },
  { value: "orders", label: "Đơn hàng & vận đơn" },
  { value: "payments", label: "Giao dịch & hoàn tiền" },
  { value: "returns", label: "Trả hàng / hoàn tiền" },
  { value: "customers", label: "Khách hàng" },
  { value: "marketing", label: "Khuyến mãi, banner, thông báo" },
  { value: "reviews", label: "Đánh giá" },
  { value: "chat", label: "Chat hỗ trợ" },
  { value: "reports", label: "Báo cáo & thống kê" },
] as const;

export type StaffPermission = (typeof STAFF_PERMISSIONS)[number]["value"];

/** `undefined` = chỉ admin; `"any"` = mọi nhân viên. */
export type RequiredPermission = StaffPermission | "any" | undefined;

export function canAccess(user: SessionUser | null, permission: RequiredPermission) {
  if (!user) return false;
  if (user.role === "admin") return true;
  if (user.role !== "staff" || permission === undefined) return false;
  return permission === "any" || (user.permissions ?? []).includes(permission);
}
