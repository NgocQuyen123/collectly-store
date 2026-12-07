/** Cấu hình menu quản trị: thêm màn mới chỉ cần sửa file này. */

export type AdminIconName = "dashboard" | "products" | "accounts" | "orders";

export type AdminNavLink = { kind: "link"; label: string; href: string; icon: AdminIconName };

export type AdminNavGroup = {
  kind: "group";
  key: string;
  label: string;
  icon: AdminIconName;
  /** Tiền tố đường dẫn thuộc nhóm; nhóm tự mở khi đang ở các trang này. */
  pathPrefixes: string[];
  items: { label: string; href: string }[];
};

export type AdminNavEntry = AdminNavLink | AdminNavGroup;

export const adminNavigation: AdminNavEntry[] = [
  { kind: "link", label: "Tổng quan", href: "/admin/dashboard", icon: "dashboard" },
  { kind: "link", label: "Đơn hàng", href: "/admin/orders", icon: "orders" },
  {
    kind: "group",
    key: "products",
    label: "Sản phẩm",
    icon: "products",
    pathPrefixes: ["/admin/products", "/admin/categories"],
    items: [
      { label: "Tất cả sản phẩm", href: "/admin/products" },
      { label: "Thêm sản phẩm", href: "/admin/products/new" },
      { label: "Tất cả danh mục", href: "/admin/categories" },
      { label: "Thêm danh mục", href: "/admin/categories/new" },
    ],
  },
  {
    kind: "group",
    key: "accounts",
    label: "Tài khoản",
    icon: "accounts",
    pathPrefixes: ["/admin/accounts"],
    items: [
      { label: "Tất cả tài khoản", href: "/admin/accounts" },
      { label: "Thêm tài khoản", href: "/admin/accounts/new" },
    ],
  },
];

export const isInGroup = (group: AdminNavGroup, pathname: string) =>
  group.pathPrefixes.some((prefix) => pathname.startsWith(prefix));
