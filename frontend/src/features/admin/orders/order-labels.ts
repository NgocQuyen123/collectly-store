import type { OrderStatus } from "@/features/orders/types";
import type { BadgeTone } from "../components/admin-badge";

export const ORDER_STATUS_TEXT: Record<OrderStatus, string> = {
  awaiting_payment: "Chờ thanh toán",
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  awaiting_pickup: "Chờ lấy hàng",
  shipping: "Đang giao",
  delivered: "Đã giao",
  returning: "Đang hoàn",
  returned: "Đã hoàn kho",
  cancelled: "Đã huỷ",
};

export const ORDER_STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  awaiting_payment: "yellow",
  pending: "yellow",
  confirmed: "blue",
  awaiting_pickup: "blue",
  shipping: "blue",
  delivered: "green",
  returning: "red",
  returned: "gray",
  cancelled: "red",
};

export const PAYMENT_TEXT: Record<string, string> = { pending: "Chưa thanh toán", paid: "Đã thanh toán", expired: "Hết hạn" };
export const PAYMENT_TONE: Record<string, BadgeTone> = { pending: "yellow", paid: "green", expired: "red" };
export const METHOD_TEXT: Record<string, string> = { bank: "Chuyển khoản", cod: "COD" };

export const ORDER_TABS: { value: string; label: string }[] = [
  { value: "", label: "Tất cả" },
  ...(Object.keys(ORDER_STATUS_TEXT) as OrderStatus[]).map((status) => ({ value: status, label: ORDER_STATUS_TEXT[status] })),
];

export const ADMIN_CANCEL_REASONS = [
  "Hết hàng",
  "Khách yêu cầu huỷ",
  "Không liên hệ được khách",
  "Nghi ngờ đơn ảo / gian lận",
  "Địa chỉ giao hàng không hợp lệ",
];

/** Trạng thái đích admin được tự đổi tới (khớp bảng chuyển trạng thái ở backend `order-status.ts`). */
export const ADMIN_STATUS_TARGETS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["awaiting_pickup", "cancelled"],
  awaiting_pickup: ["shipping", "cancelled"],
  shipping: ["delivered", "returning"],
  returning: ["returned"],
};
