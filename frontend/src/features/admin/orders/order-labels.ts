/** Hằng số hiển thị của màn quản trị đơn hàng. */

export const ORDERS_PAGE_SIZE = 20;

export const paymentFilters = [
  { label: "Tất cả", value: "" },
  { label: "Chờ thanh toán", value: "pending" },
  { label: "Đã thanh toán", value: "paid" },
  { label: "Hết hạn", value: "expired" },
] as const;

export const paymentLabels: Record<string, string> = {
  pending: "Chờ thanh toán",
  paid: "Đã thanh toán",
  expired: "Hết hạn",
};

export const orderLabels: Record<string, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  shipping: "Đang giao",
  delivered: "Đã giao",
  cancelled: "Đã hủy",
};

export const orderStatusLabel = (status: string) => orderLabels[status] ?? status;
