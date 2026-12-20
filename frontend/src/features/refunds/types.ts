import type { RefundAccount } from "@/features/orders/types";

export type RefundSource = "cancel" | "admin_cancel" | "return" | "overpaid" | "late_payment" | "manual" | "adjustment";
export type RefundStatus = "pending" | "completed";

export type Refund = {
  _id: string;
  orderId?: string;
  orderCode?: string;
  userId?: string;
  amount: number;
  reason: string;
  source: RefundSource;
  bankAccount?: Partial<RefundAccount>;
  /** Chỉ có ở khoản đang chờ chuyển: nội dung chuyển khoản (kèm mã đơn) và link ảnh QR điền sẵn. */
  transferContent?: string;
  qrUrl?: string;
  status: RefundStatus;
  transactionRef?: string;
  note?: string;
  /** Nhân viên tạo khoản hoàn tay. */
  createdBy?: string;
  processedBy?: string;
  processedAt?: string;
  createdAt: string;
};

export const REFUND_SOURCE_LABELS: Record<RefundSource, string> = {
  cancel: "Khách huỷ đơn",
  admin_cancel: "Cửa hàng huỷ đơn",
  return: "Trả hàng",
  overpaid: "Chuyển thừa tiền",
  late_payment: "Thanh toán sau khi đơn hết hạn",
  manual: "Hoàn tiền thủ công",
  adjustment: "Điều chỉnh đơn hàng",
};

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  pending: "Đang xử lý",
  completed: "Đã hoàn tiền",
};
