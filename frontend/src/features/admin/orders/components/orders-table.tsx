import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDateTime, money } from "@/lib/format";
import { AdminBadge } from "../../components/admin-badge";
import { AdminTable, Td } from "../../components/admin-table";
import { adminOrderPath } from "../api";
import { METHOD_TEXT, PAYMENT_TEXT, PAYMENT_TONE } from "../order-labels";
import { CHANNEL_TEXT, type AdminOrderRow } from "../types";
import { OrderStatusSelect } from "./order-status-select";

type Props = {
  orders: AdminOrderRow[];
  loading: boolean;
  selected: string[];
  busy: boolean;
  /** Đổi trạng thái một đơn ngay trên danh sách. */
  onChangeStatus: (order: AdminOrderRow, target: string) => void;
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  footer: React.ReactNode;
};

export function OrdersTable({ orders, loading, selected, busy, onChangeStatus, onToggle, onToggleAll, footer }: Props) {
  const router = useRouter();
  /** Bấm chỗ nào trên dòng cũng mở chi tiết; bỏ qua ô chọn, link và lúc đang bôi đen chữ. */
  const openRow = (event: React.MouseEvent<HTMLTableRowElement>, id: string) => {
    if ((event.target as HTMLElement).closest("a, button, input, select")) return;
    if (window.getSelection()?.toString()) return;
    router.push(adminOrderPath(id));
  };
  const allChecked = orders.length > 0 && orders.every((order) => selected.includes(order._id));
  return (
    <AdminTable
      loading={loading}
      rowCount={orders.length}
      empty="Chưa có đơn hàng phù hợp."
      minWidth={980}
      footer={footer}
      columns={[
        {
          label: <input type="checkbox" aria-label="Chọn tất cả" checked={allChecked} onChange={onToggleAll} />,
          className: "w-8",
        },
        { label: "Đơn hàng" },
        { label: "Ngày đặt" },
        { label: "Trạng thái" },
        { label: "Thanh toán" },
        { label: "Vận đơn" },
        { label: "Tổng", className: "text-right" },
      ]}
    >
      {orders.map((order) => (
        <tr
          key={order._id}
          className="cursor-pointer hover:bg-[#f0f6fc]"
          onClick={(event) => openRow(event, order._id)}
        >
          <Td>
            <input
              type="checkbox"
              aria-label={`Chọn đơn ${order.code}`}
              checked={selected.includes(order._id)}
              onChange={() => onToggle(order._id)}
            />
          </Td>
          <Td>
            <Link className="font-semibold text-[#2271b1] hover:underline" href={adminOrderPath(order._id)}>
              #{order.code ?? order._id.slice(-6)}
            </Link>
            <div className="text-[12px] text-[#50575e]">
              {order.shippingAddress.receiver} · {order.shippingAddress.phone}
            </div>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {order.channel && order.channel !== "web" && (
                <AdminBadge tone="blue">{CHANNEL_TEXT[order.channel]}</AdminBadge>
              )}
              {order.deliveryMethod === "pickup" && <AdminBadge>Nhận tại cửa hàng</AdminBadge>}
              {order.manualReview && <AdminBadge tone="red">Cần đối soát</AdminBadge>}
            </div>
          </Td>
          <Td className="whitespace-nowrap text-[#50575e]">{formatDateTime(order.createdAt)}</Td>
          <Td>
            <OrderStatusSelect order={order} busy={busy} onChange={(target) => onChangeStatus(order, target)} />
          </Td>
          <Td>
            <div>{METHOD_TEXT[order.paymentMethod]}</div>
            <AdminBadge tone={PAYMENT_TONE[order.paymentStatus]}>{PAYMENT_TEXT[order.paymentStatus]}</AdminBadge>
          </Td>
          <Td className="text-[12px]">
            {order.deliveryMethod === "pickup"
              ? "Không cần"
              : (order.shipment?.trackingCode ?? (order.shipment?.exportStatus ? "Chờ cấp mã" : "—"))}
          </Td>
          <Td className="text-right font-semibold">{money.format(order.totalPrice)}</Td>
        </tr>
      ))}
    </AdminTable>
  );
}
