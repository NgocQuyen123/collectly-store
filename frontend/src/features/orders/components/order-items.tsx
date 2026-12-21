import Link from "next/link";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import type { OrderItem } from "../types";

/** Danh sách sản phẩm trong đơn. `reviewable`: hiện liên kết "Đánh giá". */
export function OrderItems({ items, reviewable }: { items: OrderItem[]; reviewable?: boolean }) {
  return (
    <div>
      {items.map((item) => (
        <div key={`${item.productId}-${item.sku}`} className="order-line">
          {item.image ? <Img className="order-thumb" src={item.image} alt="" /> : <span className="order-thumb" />}
          <div style={{ flex: 1 }}>
            <Link href={`/san-pham/${item.productId}`}>
              <strong>{item.name}</strong>
            </Link>
            <div className="small muted">
              {[item.color, item.storage].filter(Boolean).join(" · ")} × {item.quantity}
            </div>
            {reviewable && (
              <Link className="text-link small" href={`/san-pham/${item.productId}#reviews`}>
                Đánh giá sản phẩm
              </Link>
            )}
          </div>
          <span>{money.format(item.price * item.quantity)}</span>
        </div>
      ))}
    </div>
  );
}
