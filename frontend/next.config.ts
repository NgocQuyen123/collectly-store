import type { NextConfig } from "next";

/**
 * Đường dẫn cũ (tiếng Anh) → đường dẫn mới (tiếng Việt không dấu). Giữ để link đã lưu
 * (thông báo trong DB, email đã gửi, banner/chiến dịch, bookmark) vẫn mở đúng trang. Mục cụ thể đặt trước.
 */
const LEGACY_ROUTES: [string, string][] = [
  ["/account/addresses", "/tai-khoan/dia-chi"],
  ["/account/notifications", "/tai-khoan/thong-bao"],
  ["/account/orders", "/tai-khoan/don-hang"],
  ["/account/password", "/tai-khoan/doi-mat-khau"],
  ["/account/refunds", "/tai-khoan/hoan-tien"],
  ["/account/returns/new", "/tai-khoan/doi-tra/tao-moi"],
  ["/account/returns", "/tai-khoan/doi-tra"],
  ["/account/wishlist", "/tai-khoan/yeu-thich"],
  ["/account", "/tai-khoan"],
  ["/users", "/tai-khoan"],
  ["/cart", "/gio-hang"],
  ["/categories", "/danh-muc"],
  ["/checkout", "/dat-hang"],
  ["/forgot-password", "/quen-mat-khau"],
  ["/login", "/dang-nhap"],
  ["/payment", "/thanh-toan"],
  ["/products", "/san-pham"], // `/products` → `/san-pham` → `/cua-hang`
  ["/register", "/dang-ky"],
  ["/verify-email", "/xac-thuc-email"],
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      // Trang danh sách sản phẩm đã bỏ, chỉ dùng Cửa Hàng; chỉ đúng `/san-pham` (chi tiết `/san-pham/<id>` vẫn giữ).
      { source: "/san-pham", destination: "/cua-hang", permanent: false },
      ...LEGACY_ROUTES.flatMap(([from, to]) => [
        { source: from, destination: to, permanent: false },
        { source: `${from}/:path*`, destination: `${to}/:path*`, permanent: false },
      ]),
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
