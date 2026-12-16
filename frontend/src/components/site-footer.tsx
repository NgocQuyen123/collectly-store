"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const directory = [
  {
    title: "Mua Sắm Và Tìm Hiểu",
    links: [
      { label: "Cửa Hàng", href: "/cua-hang" },
      { label: "Danh Mục", href: "/danh-muc" },
    ],
  },
  {
    title: "Tài Khoản",
    links: [
      { label: "Quản Lý Tài Khoản", href: "/tai-khoan" },
      { label: "Sổ Địa Chỉ", href: "/tai-khoan/dia-chi" },
      { label: "Sản Phẩm Yêu Thích", href: "/tai-khoan/yeu-thich" },
    ],
  },
  {
    title: "Đơn Hàng",
    links: [
      { label: "Giỏ Hàng", href: "/gio-hang" },
      { label: "Theo Dõi Đơn Hàng", href: "/tai-khoan/don-hang" },
    ],
  },
  {
    title: "Hỗ Trợ",
    links: [
      { label: "Thông Báo", href: "/tai-khoan/thong-bao" },
      { label: "Đổi Mật Khẩu", href: "/tai-khoan/doi-mat-khau" },
    ],
  },
  {
    title: "Về Collectly",
    links: [
      { label: "Chính Sách Vận Chuyển", href: "/chinh-sach/van-chuyen" },
      { label: "Chính Sách Đổi Trả", href: "/chinh-sach/doi-tra" },
      { label: "Chính Sách Bảo Mật", href: "/chinh-sach/bao-mat" },
      { label: "Đăng Ký Thành Viên", href: "/dang-ky" },
    ],
  },
];

const legal = [
  { label: "Điều Khoản Mua Hàng", href: "/chinh-sach/mua-hang" },
  { label: "Bản Đồ Trang", href: "/danh-muc" },
];

/** Chân trang: chú thích, danh mục liên kết nhiều cột, dòng bản quyền. Ẩn ở khu quản trị. */
export function SiteFooter() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <ol className="footer-notes">
          <li>Giá đã bao gồm VAT. Phí vận chuyển tính theo bảng giá ViettelPost tại thời điểm đặt hàng và có thể được miễn theo chương trình khuyến mãi.</li>
          <li>Đơn chuyển khoản được giữ trong 30 phút.</li>
        </ol>
        <nav className="footer-directory" aria-label="Liên kết chân trang">
          {directory.map((column) => (
            <section key={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </nav>
        <p className="footer-more">
          Xem thêm cách để mua hàng: <Link href="/cua-hang">ghé Cửa Hàng</Link> hoặc chat với nhân viên Collectly ở góc phải màn hình.
        </p>
        <div className="footer-legal">
          <span>Bản quyền © {new Date().getFullYear()} Collectly Store. Bảo lưu mọi quyền.</span>
          <ul>
            {legal.map((link) => (
              <li key={link.label}>
                <Link href={link.href}>{link.label}</Link>
              </li>
            ))}
          </ul>
          <span className="footer-locale">Việt Nam</span>
        </div>
      </div>
    </footer>
  );
}
