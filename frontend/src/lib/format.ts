/** Định dạng tiền VND, không phần thập phân: 25.000.000 ₫ */
export const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

/** Ngày giờ theo locale vi-VN; trả "—" khi thiếu hoặc không hợp lệ. */
export function formatDateTime(value?: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString("vi-VN");
}
