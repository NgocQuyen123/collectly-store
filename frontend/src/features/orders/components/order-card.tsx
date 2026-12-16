import Link from "next/link";
import { Img } from "@/components/ui/img";
import { formatDateTime, money } from "@/lib/format";
import { ORDER_STATUS_BADGE, ORDER_STATUS_LABELS } from "../order-labels";
import type { Order } from "../types";

/** Thẻ tóm tắt một đơn trong danh sách. */
export function OrderCard({ order }: { order: Order }) {
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return (
    <Link href={`/tai-khoan/don-hang/${order._id}`} className="order-card">
      <div className="row-between">
        <div>
          <strong>Đơn #{order.code ?? order._id.slice(-6).toUpperCase()}</strong>
          <div className="small muted">{formatDateTime(order.createdAt)}</div>
        </div>
        <span className={`badge ${ORDER_STATUS_BADGE[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</span>
      </div>
      <div className="order-items-mini">
        {order.items.slice(0, 4).map((item) =>
          item.image ? <Img key={item.sku} src={item.image} alt={item.name} /> : null,
        )}
        <span className="small muted">
          {order.items[0]?.name}
          {order.items.length > 1 ? ` và ${order.items.length - 1} sản phẩm khác` : ""}
        </span>
      </div>
      <div className="row-between small">
        <span className="muted">{count} sản phẩm</span>
        <strong>{money.format(order.totalPrice)}</strong>
      </div>
    </Link>
  );
}
