import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";

export type ActivityLog = {
  _id: string;
  actorId?: string;
  actorName?: string;
  actorRole?: string;
  method: string;
  path: string;
  module: string;
  action: string;
  targetId?: string;
  statusCode?: number;
  success: boolean;
  error?: string;
  ip?: string;
  createdAt: string;
};

export type ActivityLogPage = { data: ActivityLog[]; total: number; page: number; limit: number };

export const getActivityLogs = (filters: { module: string; success: string; from: string; to: string }, page: number) =>
  api<ActivityLogPage>(`/admin/activity-logs?${toQuery({ ...filters, page })}`);

/** Khớp `MODULE_LABELS` ở backend (audit/activity-labels.ts). */
export const MODULE_OPTIONS: { value: string; label: string }[] = [
  { value: "products", label: "Sản phẩm" },
  { value: "categories", label: "Danh mục" },
  { value: "brands", label: "Thương hiệu" },
  { value: "inventory", label: "Kho hàng" },
  { value: "orders", label: "Đơn hàng" },
  { value: "payments", label: "Thanh toán" },
  { value: "refunds", label: "Hoàn tiền" },
  { value: "returns", label: "Đổi trả" },
  { value: "users", label: "Tài khoản" },
  { value: "coupons", label: "Mã giảm giá" },
  { value: "shipping", label: "Vận chuyển" },
  { value: "reviews", label: "Đánh giá" },
  { value: "banners", label: "Banner" },
  { value: "campaigns", label: "Chiến dịch" },
  { value: "chat", label: "Chat" },
];
