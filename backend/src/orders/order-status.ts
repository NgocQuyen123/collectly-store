/** Vòng đời đơn hàng (UC14, UC16, UC17, UC27, UC28) — hàm thuần, có spec. */

export const ORDER_STATUSES = [
  'awaiting_payment',
  'pending',
  'confirmed',
  'awaiting_pickup',
  'shipping',
  'delivered',
  'returning',
  'returned',
  'cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  awaiting_payment: 'Chờ thanh toán',
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  awaiting_pickup: 'Chờ lấy hàng',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  returning: 'Đang hoàn hàng',
  returned: 'Đã hoàn về kho',
  cancelled: 'Đã huỷ',
};

export const PAYMENT_STATUSES = ['pending', 'paid', 'expired'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  awaiting_payment: ['pending', 'cancelled'],
  pending: ['confirmed', 'cancelled'],
  confirmed: ['awaiting_pickup', 'cancelled'],
  // Huỷ vận đơn trước khi bưu tá lấy → quay lại "Đã xác nhận".
  awaiting_pickup: ['shipping', 'confirmed', 'cancelled'],
  shipping: ['delivered', 'returning'],
  delivered: [],
  returning: ['returned'],
  returned: [],
  cancelled: [],
};

/** Đường đi thuận của đơn tới khi giao thành công; admin được phép đi tắt qua nhiều bước một lần. */
const FORWARD_PATH: readonly OrderStatus[] = [
  'pending',
  'confirmed',
  'awaiting_pickup',
  'shipping',
  'delivered',
];

/** Các bước cần đi qua để từ `from` tới `to` theo đường thuận (gồm cả `to`); `null` nếu không phải đi tới. */
export function forwardSteps(
  from: OrderStatus,
  to: OrderStatus,
): OrderStatus[] | null {
  const start = FORWARD_PATH.indexOf(from);
  const end = FORWARD_PATH.indexOf(to);
  if (start < 0 || end <= start) return null;
  return FORWARD_PATH.slice(start + 1, end + 1);
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return (
    typeof value === 'string' &&
    (ORDER_STATUSES as readonly string[]).includes(value)
  );
}

export function canTransition(from: OrderStatus, to: OrderStatus) {
  return TRANSITIONS[from]?.includes(to) ?? false;
}

/** Trạng thái được phép chuyển tới `to` (dùng làm điều kiện update nguyên tử). */
export function sourcesOf(to: OrderStatus) {
  return ORDER_STATUSES.filter((from) => canTransition(from, to));
}

/** Khách tự huỷ được khi đơn chưa bàn giao vận chuyển (UC16). */
export const CUSTOMER_CANCELLABLE: OrderStatus[] = [
  'awaiting_payment',
  'pending',
  'confirmed',
];

/**
 * Sửa được thông tin đơn (người nhận, địa chỉ; admin: cả sản phẩm, giảm giá, phí ship) khi đơn chưa "Đang giao".
 * Đơn "Chờ lấy hàng" đã có vận đơn → huỷ vận đơn, đơn quay về "Đã xác nhận" để tạo lại.
 */
export const EDITABLE_STATUSES: OrderStatus[] = [
  'awaiting_payment',
  'pending',
  'confirmed',
  'awaiting_pickup',
];

/** Admin cập nhật tay trạng thái giao hàng khi ViettelPost không gửi webhook (UC28 ngoại lệ). */
export const MANUAL_SHIPPING_TARGETS: OrderStatus[] = [
  'shipping',
  'delivered',
  'returning',
];
