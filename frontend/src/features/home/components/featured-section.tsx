import Link from "next/link";
import type { ReactNode } from "react";

/** Khung "Được chọn cho bạn"; nội dung (lưới sản phẩm) do trang truyền vào. */
export function FeaturedSection({ children }: { children: ReactNode }) {
  return (
    <section className="home-products page-shell">
      <div className="section-heading">
        <div>
          <span className="eyebrow">THE COLLECTLY EDIT</span>
          <h2>Được chọn cho bạn</h2>
        </div>
        <Link className="underlined-link" href="/products">
          Xem tất cả sản phẩm ↗
        </Link>
      </div>
      {children}
    </section>
  );
}
