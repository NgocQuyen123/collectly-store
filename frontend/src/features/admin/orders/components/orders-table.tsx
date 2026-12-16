import type { Order } from "@/features/orders/types";
import { formatDateTime, money } from "@/lib/format";
import { AdminBadge } from "../../components/admin-badge";
import { AdminTable, Td } from "../../components/admin-table";
import { METHOD_TEXT, ORDER_STATUS_TEXT, ORDER_STATUS_TONE, PAYMENT_TEXT, PAYMENT_TONE } from "../order-labels";

type Props = {
  orders: Order[];
  loading: boolean;
  selected: string[];
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onOpen: (id: string) => void;
  footer: React.ReactNode;
};

export function OrdersTable({ orders, loading, selected, onToggle, onToggleAll, onOpen, footer }: Props) {
  const allChecked = orders.length > 0 && orders.every((order) => selected.includes(order._id));
  return (
    <AdminTable
      loading={loading}
      rowCount={orders.length}
      empty="Chưa có đơn hàng phù hợp."
      minWidth={980}
      footer={footer}
      columns={[
        { label: <input type="checkbox" aria-label="Chọn tất cả" checked={allChecked} onChange={onToggleAll} />, className: "w-8" },
        { label: "Đơn hàng" },
        { label: "Ngày đặt" },
        { label: "Trạng thái" },
        { label: "Thanh toán" },
        { label: "Vận đơn" },
        { label: "Tổng", className: "text-right" },
      ]}
    >
      {orders.map((order) => (
        <tr key={order._id} className="hover:bg-[#f0f6fc]">
          <Td>
            <input type="checkbox" aria-label={`Chọn đơn ${order.code}`} checked={selected.includes(order._id)} onChange={() => onToggle(order._id)} />
          </Td>
          <Td>
            <button type="button" className="font-semibold text-[#2271b1] hover:underline" onClick={() => onOpen(order._id)}>
              #{order.code ?? order._id.slice(-6)}
            </button>
            <div className="text-[12px] text-[#50575e]">
              {order.shippingAddress.receiver} · {order.shippingAddress.phone}
            </div>
            {order.manualReview && <AdminBadge tone="red">Cần đối soát</AdminBadge>}
          </Td>
          <Td className="whitespace-nowrap text-[#50575e]">{formatDateTime(order.createdAt)}</Td>
          <Td>
            <AdminBadge tone={ORDER_STATUS_TONE[order.status]}>{ORDER_STATUS_TEXT[order.status] ?? order.status}</AdminBadge>
          </Td>
          <Td>
            <div>{METHOD_TEXT[order.paymentMethod]}</div>
            <AdminBadge tone={PAYMENT_TONE[order.paymentStatus]}>{PAYMENT_TEXT[order.paymentStatus]}</AdminBadge>
          </Td>
          <Td className="text-[12px]">{order.shipment?.trackingCode ?? "—"}</Td>
          <Td className="text-right font-semibold">{money.format(order.totalPrice)}</Td>
        </tr>
      ))}
    </AdminTable>
  );
}
