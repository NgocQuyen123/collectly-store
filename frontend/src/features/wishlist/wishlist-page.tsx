"use client";

import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { useWishlist } from "./hooks/useWishlist";

/** Sản phẩm yêu thích trong trang tài khoản (UC12). */
export function WishlistPage() {
  const { items, loadError, error, remove } = useWishlist();
  if (loadError) return <ErrorMessage>{loadError}</ErrorMessage>;
  if (!items) return <LoadingMessage />;
  return (
    <div className="stack">
      <h1>Yêu thích</h1>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {items.length === 0 ? (
        <EmptyState
          icon="♡"
          title="Chưa có sản phẩm yêu thích"
          description="Nhấn biểu tượng trái tim trên sản phẩm để lưu lại xem sau."
          action={{ label: "Khám phá cửa hàng", href: "/cua-hang" }}
        />
      ) : (
        <div className="product-grid">
          {items.map((item) => (
            <article key={item._id} className={`tile${item.available ? "" : " unavailable"}`}>
              <Link className="tile-media" href={`/san-pham/${item._id}`}>
                {item.image ? <Img src={item.image} alt={item.name} /> : <span className="tile-placeholder">{item.name.charAt(0)}</span>}
              </Link>
              <div className="tile-body">
                <h3 className="tile-name">
                  <Link href={`/san-pham/${item._id}`}>{item.name}</Link>
                </h3>
                <p className="tile-price">Từ {money.format(item.minPrice)}</p>
                <p className="tile-meta">
                  <span className={item.available && item.inStock ? "text-success" : "text-danger"}>
                    {!item.available ? "Ngừng kinh doanh" : item.inStock ? "Còn hàng" : "Hết hàng"}
                  </span>
                  <button type="button" className="text-link" onClick={() => void remove(item._id)}>
                    Bỏ thích
                  </button>
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
