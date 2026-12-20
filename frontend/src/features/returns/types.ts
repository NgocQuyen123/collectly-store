import type { RefundAccount } from "@/features/orders/types";

export type ReturnStatus = "pending" | "approved" | "rejected" | "received" | "completed" | "cancelled";
/** "exchange" (đổi sản phẩm) đã bỏ: chỉ còn trong dữ liệu cũ, khách không gửi được nữa. */
export type ReturnType = "refund" | "exchange";

export type ReturnItem = {
  productId: string;
  sku: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
};

export type ReturnRequest = {
  _id: string;
  orderId: string;
  orderCode: string;
  userId: string;
  type: ReturnType;
  items: ReturnItem[];
  reason: string;
  description?: string;
  images: string[];
  video?: string;
  refundAccount?: RefundAccount;
  refundAmount?: number;
  status: ReturnStatus;
  adminNote?: string;
  rejectReason?: string;
  returnTrackingCode?: string;
  history: { status: string; at: string; by?: string; note?: string }[];
  createdAt: string;
};

export type ReturnInput = {
  orderId: string;
  type: "refund";
  items: { productId: string; sku: string; quantity: number }[];
  reason: string;
  description?: string;
  images: string[];
  video: string;
  refundAccount: RefundAccount;
};

export const RETURN_REASONS = [
  "Sản phẩm lỗi / không hoạt động",
  "Giao sai sản phẩm / sai phiên bản",
  "Sản phẩm bị hư hỏng khi vận chuyển",
  "Thiếu phụ kiện / quà tặng",
  "Không đúng mô tả",
  "Lý do khác",
] as const;

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  pending: "Chờ duyệt",
  approved: "Đã duyệt — chờ gửi hàng",
  rejected: "Từ chối",
  received: "Đã nhận hàng trả",
  completed: "Hoàn tất",
  cancelled: "Khách đã hủy",
};

export const RETURN_STATUS_BADGE: Record<ReturnStatus, string> = {
  pending: "badge-orange",
  approved: "badge-blue",
  rejected: "badge-red",
  received: "badge-blue",
  completed: "badge-green",
  cancelled: "badge-red",
};

export const RETURN_TYPE_LABELS: Record<ReturnType, string> = {
  refund: "Trả hàng hoàn tiền",
  exchange: "Đổi sản phẩm",
};
