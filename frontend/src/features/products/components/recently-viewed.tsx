"use client";

import Link from "next/link";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { useRecentProducts } from "../hooks/useRecentProducts";

/** Sản phẩm đã xem gần đây (UC11 — gợi ý thêm). */
export function RecentlyViewed({ excludeId }: { excludeId?: string }) {
  const items = useRecentProducts(excludeId);
  if (!items.length) return null;
  return (
    <section className="section">
      <h2 className="section-title">
        Đã xem gần đây. <span className="headline-soft">Quay lại món bạn quan tâm.</span>
      </h2>
      <div className="shelf">
        {items.map((item) => (
          <article key={item.id} className="tile">
            <Link className="tile-media" href={`/san-pham/${item.id}`}>
              {item.image ? <Img src={item.image} alt={item.name} /> : <span className="tile-placeholder">{item.name.charAt(0)}</span>}
            </Link>
            <div className="tile-body">
              <h3 className="tile-name">
                <Link href={`/san-pham/${item.id}`}>{item.name}</Link>
              </h3>
              <p className="tile-price">Từ {money.format(item.price)}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
