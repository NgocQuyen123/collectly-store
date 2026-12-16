import type { OrderStatus, PaymentMethod, PaymentStatus } from "./types";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: "Chờ thanh toán",
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  awaiting_pickup: "Chờ lấy hàng",
  shipping: "Đang giao",
  delivered: "Đã giao",
  returning: "Đang hoàn hàng",
  returned: "Đã hoàn về kho",
  cancelled: "Đã huỷ",
};

/** Màu badge trang khách theo trạng thái. */
export const ORDER_STATUS_BADGE: Record<OrderStatus, string> = {
  awaiting_payment: "badge-orange",
  pending: "badge-orange",
  confirmed: "badge-blue",
  awaiting_pickup: "badge-blue",
  shipping: "badge-blue",
  delivered: "badge-green",
  returning: "badge-red",
  returned: "badge",
  cancelled: "badge-red",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  bank: "Chuyển khoản (QR)",
  cod: "Thanh toán khi nhận hàng",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: "Chưa thanh toán",
  paid: "Đã thanh toán",
  expired: "Hết hạn",
};

/** Tab lọc trang "Đơn hàng của tôi". */
export const CUSTOMER_ORDER_TABS: { value: OrderStatus | ""; label: string }[] = [
  { value: "", label: "Tất cả" },
  { value: "awaiting_payment", label: "Chờ thanh toán" },
  { value: "pending", label: "Chờ xác nhận" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "shipping", label: "Đang giao" },
  { value: "delivered", label: "Đã giao" },
  { value: "cancelled", label: "Đã huỷ" },
];

/** Các bước tiến trình hiển thị ở chi tiết đơn. */
export const PROGRESS_STEPS: { status: OrderStatus; label: string }[] = [
  { status: "pending", label: "Đặt hàng" },
  { status: "confirmed", label: "Xác nhận" },
  { status: "awaiting_pickup", label: "Chờ lấy hàng" },
  { status: "shipping", label: "Đang giao" },
  { status: "delivered", label: "Đã giao" },
];

const PROGRESS_ORDER: OrderStatus[] = ["awaiting_payment", "pending", "confirmed", "awaiting_pickup", "shipping", "delivered"];

/** Bước đã hoàn thành? (đơn huỷ/hoàn không tô tiến trình) */
export function stepDone(current: OrderStatus, step: OrderStatus) {
  const currentIndex = PROGRESS_ORDER.indexOf(current);
  return currentIndex >= 0 && currentIndex >= PROGRESS_ORDER.indexOf(step);
}
