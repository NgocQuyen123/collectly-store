/** Cấu hình menu quản trị: thêm màn mới chỉ cần sửa file này. `permission` quyết định ai thấy mục đó. */
import type { RequiredPermission } from "./admin-permissions";

export type AdminIconName =
  | "dashboard"
  | "products"
  | "inventory"
  | "accounts"
  | "orders"
  | "payments"
  | "marketing"
  | "shipping"
  | "chat"
  | "reports"
  | "reviews"
  | "logs"
  | "media"
  | "settings";

/** Huy hiệu số hiện cạnh mục menu (lấy từ `useNavBadges`). */
export type AdminBadgeKey =
  "orders" | "returns" | "inventory" | "chat" | "reviews" | "transactions" | "refunds" | "cod";

type NavItem = { label: string; href: string; permission: RequiredPermission; badge?: AdminBadgeKey };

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

/** Thứ tự: việc cần xử lý hằng ngày ở trên, cài đặt (chỉ admin) ở cuối. */
export const adminNavigation: AdminNavEntry[] = [
  { kind: "link", label: "Tổng quan", href: "/admin/dashboard", icon: "dashboard", permission: "any" },
  {
    kind: "group",
    key: "orders",
    label: "Đơn hàng",
    icon: "orders",
    pathPrefixes: ["/admin/orders", "/admin/returns"],
    items: [
      { label: "Tất cả đơn hàng", href: "/admin/orders", permission: "orders", badge: "orders" },
      { label: "Vận đơn chờ xuất", href: "/admin/orders/waybills", permission: "orders" },
      { label: "Trả hàng / hoàn tiền", href: "/admin/returns", permission: "returns", badge: "returns" },
      { label: "Hóa đơn", href: "/admin/orders/invoices", permission: "orders" },
    ],
  },
  {
    kind: "group",
    key: "products",
    label: "Sản phẩm",
    icon: "products",
    pathPrefixes: ["/admin/products", "/admin/categories", "/admin/brands"],
    items: [
      { label: "Tất cả sản phẩm", href: "/admin/products", permission: "products" },
      { label: "Danh mục", href: "/admin/categories", permission: "products" },
      { label: "Thương hiệu", href: "/admin/brands", permission: "products" },
    ],
  },
  {
    kind: "group",
    key: "warehouse",
    label: "Kho hàng",
    icon: "inventory",
    pathPrefixes: ["/admin/inventory", "/admin/stock-receipts", "/admin/suppliers"],
    items: [
      { label: "Tồn kho", href: "/admin/inventory", permission: "inventory", badge: "inventory" },
      { label: "Nhập hàng", href: "/admin/stock-receipts", permission: "inventory" },
      { label: "Nhà cung cấp", href: "/admin/suppliers", permission: "inventory" },
    ],
  },
  {
    kind: "group",
    key: "customers",
    label: "Khách hàng & hỗ trợ",
    icon: "accounts",
    pathPrefixes: ["/admin/customers", "/admin/chat", "/admin/reviews"],
    items: [
      { label: "Khách hàng", href: "/admin/customers", permission: "customers" },
      { label: "Chat hỗ trợ", href: "/admin/chat", permission: "chat", badge: "chat" },
      { label: "Đánh giá", href: "/admin/reviews", permission: "reviews", badge: "reviews" },
    ],
  },
  {
    kind: "group",
    key: "marketing",
    label: "Marketing",
    icon: "marketing",
    pathPrefixes: ["/admin/banners", "/admin/store-shelves", "/admin/shipping/rules"],
    items: [
      { label: "Miễn phí vận chuyển", href: "/admin/shipping/rules", permission: "marketing" },
      { label: "Banner", href: "/admin/banners", permission: "marketing" },
      { label: "Kệ cửa hàng", href: "/admin/store-shelves", permission: "marketing" },
    ],
  },
  {
    kind: "group",
    key: "finance",
    label: "Tài chính",
    icon: "payments",
    pathPrefixes: ["/admin/transactions", "/admin/refunds", "/admin/cod"],
    items: [
      { label: "Giao dịch SePay", href: "/admin/transactions", permission: "payments", badge: "transactions" },
      { label: "Hoàn tiền", href: "/admin/refunds", permission: "payments", badge: "refunds" },
      { label: "Đối soát COD", href: "/admin/cod", permission: "payments", badge: "cod" },
    ],
  },
  { kind: "link", label: "Báo cáo", href: "/admin/reports", icon: "reports", permission: "reports" },
  { kind: "link", label: "Thư viện ảnh", href: "/admin/media", icon: "media", permission: "any" },
  {
    kind: "group",
    key: "settings",
    label: "Cài đặt",
    icon: "settings",
    pathPrefixes: [
      "/admin/settings",
      "/admin/sepay",
      "/admin/shipping/settings",
      "/admin/seller",
      "/admin/activity-logs",
    ],
    items: [
      { label: "Cài đặt chung", href: "/admin/settings", permission: undefined },
      { label: "Thanh toán SePay", href: "/admin/sepay", permission: undefined },
      { label: "Vận chuyển ViettelPost", href: "/admin/shipping/settings", permission: undefined },
      { label: "Thông tin người bán", href: "/admin/seller", permission: undefined },
      { label: "Nhật ký hoạt động", href: "/admin/activity-logs", permission: undefined },
    ],
  },
];

/**
 * Mục menu đang được chọn: href dài nhất khớp đường dẫn hiện tại (kể cả trang con như chi tiết đơn,
 * sửa sản phẩm), để `/admin/orders/invoices` chỉ sáng "Hóa đơn" chứ không sáng cả "Tất cả đơn hàng".
 */
export function activeHref(entries: AdminNavEntry[], pathname: string): string | undefined {
  const hrefs = entries.flatMap((entry) =>
    entry.kind === "link" ? [entry.href] : entry.items.map((item) => item.href),
  );
  return hrefs
    .filter((href) => pathname === href || pathname.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0];
}

/** Tổng huy hiệu của một nhóm (hiện ở dòng nhóm khi đang thu gọn). */
export const groupBadge = (group: AdminNavGroup, badges: Record<AdminBadgeKey, number>) =>
  group.items.reduce((sum, item) => sum + (item.badge ? badges[item.badge] : 0), 0);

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
  if (pathname === "/admin/staff" || pathname.startsWith("/admin/staff/")) return undefined;
  if (["/admin/coupons", "/admin/campaigns"].some((path) => pathname === path || pathname.startsWith(`${path}/`)))
    return "marketing";
  const items = adminNavigation.flatMap((entry) => (entry.kind === "link" ? [entry] : entry.items));
  const match = items
    .filter((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0];
  return match ? match.permission : "any";
}
