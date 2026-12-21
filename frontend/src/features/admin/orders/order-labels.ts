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

export const PAYMENT_TEXT: Record<string, string> = {
  pending: "Chưa thanh toán",
  paid: "Đã thanh toán",
  expired: "Hết hạn",
};
export const PAYMENT_TONE: Record<string, BadgeTone> = { pending: "yellow", paid: "green", expired: "red" };
export const METHOD_TEXT: Record<string, string> = { bank: "Chuyển khoản", cod: "COD" };

export const ORDER_TABS: { value: string; label: string }[] = [
  { value: "", label: "Tất cả" },
  ...(Object.keys(ORDER_STATUS_TEXT) as OrderStatus[]).map((status) => ({
    value: status,
    label: ORDER_STATUS_TEXT[status],
  })),
];

export const ADMIN_CANCEL_REASONS = [
  "Hết hàng",
  "Khách yêu cầu huỷ",
  "Không liên hệ được khách",
  "Nghi ngờ đơn ảo / gian lận",
  "Địa chỉ giao hàng không hợp lệ",
];

/** Trạng thái đích admin được tự đổi tới (khớp bảng chuyển trạng thái ở backend `order-status.ts`). */
/** Thứ tự các bước tới khi giao thành công (khớp `forwardSteps` ở backend). */
export const FORWARD_PATH: OrderStatus[] = ["pending", "confirmed", "awaiting_pickup", "shipping", "delivered"];

/** Trạng thái chỉ có với đơn giao qua đơn vị vận chuyển (đơn nhận tại cửa hàng không có). */
const CARRIER_STATUSES: OrderStatus[] = ["awaiting_pickup", "shipping", "returning"];

/**
 * Trạng thái đích cho một đơn: đơn chuyển khoản chưa thanh toán chưa được đi tới (cần xác nhận trước);
 * đơn nhận tại cửa hàng đi thẳng tới "Đã giao" (khách lấy hàng tại quầy).
 */
export function adminStatusTargets(order: {
  status: OrderStatus;
  paymentMethod: string;
  paymentStatus: string;
  deliveryMethod?: string;
}) {
  let targets = ADMIN_STATUS_TARGETS[order.status] ?? [];
  if (order.deliveryMethod === "pickup") targets = targets.filter((target) => !CARRIER_STATUSES.includes(target));
  const bankUnpaid = order.paymentMethod === "bank" && order.paymentStatus !== "paid";
  return bankUnpaid && order.status === "pending"
    ? targets.filter((target) => !FORWARD_PATH.includes(target))
    : targets;
}

export const DELIVERY_TEXT: Record<string, string> = { shipping: "Giao tận nơi", pickup: "Nhận tại cửa hàng" };

export const ADMIN_STATUS_TARGETS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  pending: ["confirmed", "awaiting_pickup", "shipping", "delivered", "cancelled"],
  confirmed: ["awaiting_pickup", "shipping", "delivered", "cancelled"],
  awaiting_pickup: ["shipping", "delivered", "cancelled"],
  shipping: ["delivered", "returning"],
  returning: ["returned"],
};

/** Đơn xoá được: đã huỷ / hết hạn và chưa nhận tiền (backend kiểm lại, thêm điều kiện chưa có hoàn tiền). */
export const canDeleteOrder = (order: { status: string; paymentStatus: string; receivedAmount?: number }) =>
  order.status === "cancelled" && order.paymentStatus !== "paid" && !order.receivedAmount;
