/** Mô tả thao tác từ method + đường dẫn (UC41) — hàm thuần. */

const MODULE_LABELS: Record<string, string> = {
  products: 'Sản phẩm',
  categories: 'Danh mục',
  brands: 'Thương hiệu',
  inventory: 'Kho hàng',
  orders: 'Đơn hàng',
  payments: 'Thanh toán',
  refunds: 'Hoàn tiền',
  returns: 'Đổi trả',
  users: 'Tài khoản',
  coupons: 'Mã giảm giá',
  shipping: 'Vận chuyển',
  reviews: 'Đánh giá',
  banners: 'Banner',
  campaigns: 'Chiến dịch',
  chat: 'Chat',
  notifications: 'Thông báo',
};

const METHOD_LABELS: Record<string, string> = {
  POST: 'Tạo / thực hiện',
  PUT: 'Cập nhật',
  PATCH: 'Cập nhật',
  DELETE: 'Xoá',
};

const OBJECT_ID = /^[a-f0-9]{24}$/i;

export function describeRequest(method: string, path: string) {
  const segments = path.split('?')[0].split('/').filter(Boolean);
  const parts = segments[0] === 'api' ? segments.slice(1) : segments;
  const scoped = parts[0] === 'admin' ? parts.slice(1) : parts;
  const module = scoped[0] ?? 'other';
  const targetId = scoped.find((segment) => OBJECT_ID.test(segment));
  const actionWord = scoped
    .filter((segment) => !OBJECT_ID.test(segment))
    .slice(1)
    .join(' / ');
  const action = `${METHOD_LABELS[method] ?? method} ${MODULE_LABELS[module] ?? module}${actionWord ? ` (${actionWord})` : ''}`;
  return { module, targetId, action };
}
