export const ORDER_STATUSES = [
  "awaiting_payment",
  "pending",
  "confirmed",
  "awaiting_pickup",
  "shipping",
  "delivered",
  "returning",
  "returned",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type PaymentMethod = "bank" | "cod";
export type PaymentStatus = "pending" | "paid" | "expired";

export type OrderItem = {
  productId: string;
  sku: string;
  name: string;
  price: number;
  quantity: number;
  weight?: number;
  color?: string;
  storage?: string;
  image?: string;
};

export type OrderAddress = {
  receiver: string;
  phone: string;
  detail: string;
  provinceId?: number;
  provinceName?: string;
  districtId?: number;
  wardId?: number;
  wardName?: string;
};

export type ShipmentEvent = { statusCode: number; statusName?: string; note?: string; at: string; source?: string };

export type OrderShipment = {
  trackingCode?: string;
  fee?: number;
  serviceCode?: string;
  weight?: number;
  statusCode?: number;
  statusName?: string;
  events: ShipmentEvent[];
  expectedHours?: number;
  createdAt?: string;
  codCollected?: boolean;
  cancelledTrackingCodes?: string[];
};

export type OrderShippingInfo = {
  provider: string;
  serviceCode?: string;
  serviceName?: string;
  estimatedTime?: string;
};

export type StatusEntry = { status: string; at: string; note?: string; by?: string };

export type Order = {
  _id: string;
  code?: string;
  userId: string;
  items: OrderItem[];
  shippingAddress: OrderAddress;
  subtotal?: number;
  discount: number;
  couponCode?: string;
  shippingFee?: number;
  shippingFeeOriginal?: number;
  shippingDiscount?: number;
  shippingRuleName?: string;
  shippingFeeSource?: "viettelpost" | "fallback" | "none";
  totalWeight?: number;
  codAmount?: number;
  shipping?: OrderShippingInfo;
  shipment?: OrderShipment;
  totalPrice: number;
  receivedAmount?: number;
  status: OrderStatus;
  statusLabel?: string;
  statusHistory: StatusEntry[];
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  manualReview?: boolean;
  manualReviewReason?: string;
  note?: string;
  expiresAt?: string;
  paidAt?: string;
  confirmedAt?: string;
  deliveredAt?: string;
  cancelledAt?: string;
  cancelReason?: string;
  cancelledBy?: string;
  createdAt: string;
  updatedAt?: string;
};

export type CustomerOrderDetail = Order & {
  canCancel: boolean;
  canPay: boolean;
  canReview: boolean;
  canReturn: boolean;
  returnDeadline?: string;
};

/** Có hóa đơn khi đơn đã thu đủ tiền và không bị huỷ. */
export const canInvoice = (order: Pick<Order, "status" | "paymentStatus">) =>
  order.paymentStatus === "paid" && order.status !== "cancelled";

export type ReorderResult = { added: number; skipped: string[]; limited: string[] };

export type OrderListPage = {
  data: Order[];
  total: number;
  page: number;
  limit: number;
  counts: Partial<Record<OrderStatus, number>>;
};

export type RefundAccount = { bankName: string; accountNumber: string; accountName: string };

export const CUSTOMER_CANCEL_REASONS = [
  "Đổi ý, không muốn mua nữa",
  "Muốn đổi địa chỉ / thông tin nhận hàng",
  "Muốn đổi sản phẩm / thêm mã giảm giá",
  "Tìm được giá tốt hơn",
  "Thời gian giao hàng quá lâu",
  "Lý do khác",
] as const;

/** Thông tin xem trước tiền đơn (POST /orders/quote). */
export type OrderQuote = {
  items: OrderItem[];
  subtotal: number;
  totalWeight: number;
  coupon: { code: string; discount: number; error?: string } | null;
  discount: number;
  shippingFeeOriginal: number;
  shippingDiscount: number;
  shippingFee: number;
  shippingFeeSource: "viettelpost" | "fallback" | "none";
  shippingRule: { id: string; name: string } | null;
  shipping?: OrderShippingInfo;
  total: number;
};

export type QuoteInput = {
  items: { productId: string; sku: string; quantity: number }[];
  shippingAddress?: OrderAddress;
  paymentMethod?: PaymentMethod;
  serviceCode?: string;
  couponCode?: string;
};
