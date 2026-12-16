"use client";

import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { Img } from "@/components/ui/img";
import { clearRecentProducts, removeRecentProduct } from "@/lib/browser-storage";
import { money } from "@/lib/format";
import { useRecentProducts } from "./hooks/useRecentProducts";

/** Xem và quản lý sản phẩm đã xem gần đây (lưu trên trình duyệt này). */
export function RecentlyViewedPage() {
  const items = useRecentProducts();
  return (
    <div className="stack">
      <div className="row-between">
        <h1>Đã xem gần đây</h1>
        {items.length > 0 && (
          <button type="button" className="button button-outline button-small" onClick={clearRecentProducts}>
            Xóa tất cả
          </button>
        )}
      </div>
      <p className="muted small">Danh sách lưu trên trình duyệt này, tối đa 12 sản phẩm.</p>
      {items.length === 0 && (
        <EmptyState
          icon="👀"
          title="Chưa xem sản phẩm nào"
          description="Sản phẩm bạn mở xem sẽ xuất hiện ở đây."
          action={{ label: "Đến Cửa Hàng", href: "/cua-hang" }}
        />
      )}
      {items.map((item) => (
        <article key={item.id} className="order-line">
          {item.image ? <Img className="order-thumb" src={item.image} alt="" /> : <span className="order-thumb" />}
          <div style={{ flex: 1 }}>
            <Link className="text-link" href={`/san-pham/${item.id}`}>
              {item.name}
            </Link>
            <div className="small muted">{money.format(item.price)}</div>
          </div>
          <button
            type="button"
            className="button button-outline button-small"
            aria-label={`Xóa ${item.name} khỏi danh sách`}
            onClick={() => removeRecentProduct(item.id)}
          >
            Xóa
          </button>
        </article>
      ))}
    </div>
  );
}
