/** Cấu hình menu quản trị: thêm màn mới chỉ cần sửa file này. `permission` quyết định ai thấy mục đó. */
import type { RequiredPermission } from "./admin-permissions";

export type AdminIconName =
  | "dashboard"
  | "products"
  | "accounts"
  | "orders"
  | "payments"
  | "marketing"
  | "shipping"
  | "chat"
  | "reports"
  | "reviews"
  | "logs"
  | "media";

type NavItem = { label: string; href: string; permission: RequiredPermission };

export type AdminNavLink = { kind: "link"; icon: AdminIconName } & NavItem;

export type AdminNavGroup = {
  kind: "group";
  key: string;
  label: string;
  icon: AdminIconName;
  /** Tiền tố đường dẫn thuộc nhóm; nhóm tự mở khi đang ở các trang này. */
  pathPrefixes: string[];
  items: NavItem[];
};

export type AdminNavEntry = AdminNavLink | AdminNavGroup;

export const adminNavigation: AdminNavEntry[] = [
  { kind: "link", label: "Tổng quan", href: "/admin/dashboard", icon: "dashboard", permission: "any" },
  {
    kind: "group",
    key: "orders",
    label: "Đơn hàng",
    icon: "orders",
    pathPrefixes: ["/admin/orders", "/admin/returns"],
    items: [
      { label: "Tất cả đơn hàng", href: "/admin/orders", permission: "orders" },
      { label: "Hóa đơn", href: "/admin/orders/invoices", permission: "orders" },
      { label: "Đổi / trả hàng", href: "/admin/returns", permission: "returns" },
    ],
  },
  {
    kind: "group",
    key: "payments",
    label: "Thanh toán",
    icon: "payments",
    pathPrefixes: ["/admin/transactions", "/admin/refunds", "/admin/cod", "/admin/sepay"],
    items: [
      { label: "Giao dịch SePay", href: "/admin/transactions", permission: "payments" },
      { label: "Hoàn tiền", href: "/admin/refunds", permission: "payments" },
      { label: "Đối soát COD", href: "/admin/cod", permission: "payments" },
      { label: "Cấu hình SePay", href: "/admin/sepay", permission: undefined },
    ],
  },
  {
    kind: "group",
    key: "products",
    label: "Sản phẩm",
    icon: "products",
    pathPrefixes: ["/admin/products", "/admin/categories", "/admin/brands", "/admin/inventory", "/admin/reviews"],
    items: [
      { label: "Tất cả sản phẩm", href: "/admin/products", permission: "products" },
      { label: "Thêm sản phẩm", href: "/admin/products/new", permission: "products" },
      { label: "Danh mục", href: "/admin/categories", permission: "products" },
      { label: "Thương hiệu", href: "/admin/brands", permission: "products" },
      { label: "Tồn kho", href: "/admin/inventory", permission: "inventory" },
      { label: "Đánh giá", href: "/admin/reviews", permission: "reviews" },
    ],
  },
  {
    kind: "group",
    key: "marketing",
    label: "Marketing",
    icon: "marketing",
    pathPrefixes: ["/admin/coupons", "/admin/banners", "/admin/store-shelves", "/admin/campaigns"],
    items: [
      { label: "Mã giảm giá", href: "/admin/coupons", permission: "marketing" },
      { label: "Banner", href: "/admin/banners", permission: "marketing" },
      { label: "Kệ cửa hàng", href: "/admin/store-shelves", permission: "marketing" },
      { label: "Gửi thông báo", href: "/admin/campaigns", permission: "marketing" },
    ],
  },
  {
    kind: "group",
    key: "shipping",
    label: "Vận chuyển",
    icon: "shipping",
    pathPrefixes: ["/admin/shipping"],
    items: [
      { label: "Miễn phí vận chuyển", href: "/admin/shipping/rules", permission: "marketing" },
      { label: "Cấu hình ViettelPost", href: "/admin/shipping/settings", permission: undefined },
    ],
  },
  { kind: "link", label: "Thư viện ảnh", href: "/admin/media", icon: "media", permission: "any" },
  { kind: "link", label: "Chat hỗ trợ", href: "/admin/chat", icon: "chat", permission: "chat" },
  {
    kind: "group",
    key: "accounts",
    label: "Tài khoản",
    icon: "accounts",
    pathPrefixes: ["/admin/customers", "/admin/staff", "/admin/seller"],
    items: [
      { label: "Khách hàng", href: "/admin/customers", permission: "customers" },
      { label: "Nhân viên", href: "/admin/staff", permission: undefined },
      { label: "Thông tin người bán", href: "/admin/seller", permission: undefined },
    ],
  },
  { kind: "link", label: "Báo cáo", href: "/admin/reports", icon: "reports", permission: "reports" },
  { kind: "link", label: "Nhật ký hoạt động", href: "/admin/activity-logs", icon: "logs", permission: undefined },
];

export const isInGroup = (group: AdminNavGroup, pathname: string) =>
  group.pathPrefixes.some((prefix) => pathname.startsWith(prefix));

/** Menu đã lọc theo quyền; nhóm không còn mục nào thì ẩn. */
export function navigationFor(can: (permission: RequiredPermission) => boolean): AdminNavEntry[] {
  return adminNavigation.flatMap((entry): AdminNavEntry[] => {
    if (entry.kind === "link") return can(entry.permission) ? [entry] : [];
    const items = entry.items.filter((item) => can(item.permission));
    return items.length ? [{ ...entry, items }] : [];
  });
}

/** Quyền cần cho một đường dẫn (khớp tiền tố dài nhất); không khớp mục nào → chỉ cần là nhân viên. */
export function permissionForPath(pathname: string): RequiredPermission {
  const items = adminNavigation.flatMap((entry) => (entry.kind === "link" ? [entry] : entry.items));
  const match = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match ? match.permission : "any";
}
