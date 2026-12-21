import type { Order, OrderAddress, OrderItem, PaymentMethod } from "@/features/orders/types";
import type { Refund } from "@/features/refunds/types";
import type { VariantOption } from "../hooks/useVariantSearch";

export type AdminOrdersFilters = {
  search: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  from: string;
  to: string;
  manualReview: string;
  channel: string;
};

/** Dòng trong danh sách đơn admin. */
export type AdminOrderRow = Order & AdminOrderExtras;

export type AdminOrdersPage = {
  data: AdminOrderRow[];
  total: number;
  page: number;
  limit: number;
  counts?: Record<string, number>;
};

export type OrderCustomer = { _id: string; name: string; email?: string; phone?: string };

export type AdminOrderDetail = Order &
  AdminOrderExtras & {
    customer: OrderCustomer | null;
    sepayTransactionId?: string;
    referenceCode?: string;
    codRemittance?: { amount: number; remittedAt: string; reference?: string; recordedBy?: string };
  };

export type WaybillDraft = {
  orderId: string;
  code?: string;
  status: string;
  receiver: OrderAddress;
  items: {
    sku: string;
    name: string;
    quantity: number;
    weight: number;
    length?: number;
    width?: number;
    height?: number;
  }[];
  weight: number;
  length: number;
  width: number;
  height: number;
  /** Sản phẩm chưa khai đủ khối lượng / kích thước. */
  missingInfo: string[];
  codAmount: number;
  productValue: number;
  serviceCode: string;
  payer: number;
  sender?: { name?: string; phone?: string; address?: string };
};

export type WaybillInput = {
  serviceCode?: string;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  payer?: number;
  note?: string;
};

/** Kênh bán: web = khách tự đặt; còn lại = nhân viên tạo tay. */
export type OrderChannel = "web" | "phone" | "zalo" | "facebook" | "store" | "other";
export type DeliveryMethod = "shipping" | "pickup";
export type ManualChannel = Exclude<OrderChannel, "web">;

export const CHANNEL_TEXT: Record<OrderChannel, string> = {
  web: "Website",
  phone: "Điện thoại",
  zalo: "Zalo",
  facebook: "Facebook",
  store: "Tại cửa hàng",
  other: "Khác",
};

export const MANUAL_CHANNELS: ManualChannel[] = ["phone", "zalo", "facebook", "store", "other"];

/** Trường riêng của đơn chỉ quản trị thấy (kênh bán, hình thức nhận, nhân viên tạo đơn). */
export type AdminOrderExtras = {
  channel?: OrderChannel;
  deliveryMethod?: DeliveryMethod;
  createdBy?: string;
};

/** Khách tìm thấy khi tạo đơn tay (kèm địa chỉ mặc định để điền sẵn). */
export type ManualCustomer = {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  locked: boolean;
  address?: OrderAddress;
};

export type ManualProduct = VariantOption;

export type ManualOrderInput = {
  items: { productId: string; sku: string; quantity: number }[];
  deliveryMethod: DeliveryMethod;
  shippingAddress?: OrderAddress;
  paymentMethod: PaymentMethod;
  discount?: number;
  shippingFee?: number;
};

export type CreateManualOrderInput = ManualOrderInput & {
  customerId?: string;
  customer?: { name: string; phone: string; email?: string };
  channel: ManualChannel;
  paid: boolean;
  confirm: boolean;
  note?: string;
};

export type ManualOrderQuote = {
  items: OrderItem[];
  subtotal: number;
  quotedShippingFee: number;
  shippingFeeSource: "viettelpost" | "fallback" | "none";
  shippingRule: { id: string; name: string } | null;
  discount: number;
  shippingFee: number;
  total: number;
  totalWeight: number;
};

/** Nhân viên sửa đơn chưa "Đang giao". Trường bỏ trống = giữ nguyên. */
export type AdminEditOrderInput = {
  shippingAddress?: OrderAddress;
  note?: string;
  items?: { productId: string; sku: string; quantity: number }[];
  deliveryMethod?: DeliveryMethod;
  discount?: number;
  shippingFee?: number;
  reason?: string;
};

export type OrderEditSummary = {
  changes: string[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  oldTotal: number;
  total: number;
  /** Đơn đã thanh toán mà tổng giảm → số tiền sẽ tạo yêu cầu hoàn. */
  refund: number;
  /** Đơn đang chờ lấy hàng có vận đơn → vận đơn sẽ bị huỷ, cần tạo lại. */
  cancelWaybill: boolean;
  items?: OrderItem[];
};

export type OrderRefundSummary = { paid: number; refunded: number; refundable: number; items: Refund[] };

export type OrderRefundInput = {
  amount: number;
  reason: string;
  bankAccount?: { bankName: string; accountNumber: string; accountName: string };
};

export type BulkOrderResult = { results: { id: string; ok: boolean; error?: string }[]; succeeded: number };
/** Đơn đã bấm "Tạo vận đơn", đang chờ xuất vào file Excel import ViettelPost. */
export type WaybillQueueRow = {
  _id: string;
  code?: string;
  receiver: string;
  phone: string;
  address: string;
  itemCount: number;
  weight: number;
  codAmount: number;
  serviceCode?: string;
  queuedAt?: string;
};

export type BulkWaybillResult = {
  results: { id: string; ok: boolean; trackingCode?: string; error?: string }[];
  created: number;
};
