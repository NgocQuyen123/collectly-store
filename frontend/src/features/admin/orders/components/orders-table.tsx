import { formatDateTime, money } from "@/lib/format";
import type { AdminOrder } from "../../api";
import { TableStateRow } from "../../components/table-state-row";
import { orderStatusLabel } from "../order-labels";
import { PaymentBadge } from "./payment-badge";

type OrdersTableProps = {
  orders: AdminOrder[];
  loading: boolean;
  onSelect: (order: AdminOrder) => void;
};

const COLUMN_COUNT = 5;

export function OrdersTable({ orders, loading, onSelect }: OrdersTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[850px] border-collapse text-left text-[13px]">
        <thead className="bg-[#f6f7f7] text-[#2c3338]">
          <tr className="border-b border-[#c3c4c7]">
            <th className="px-4 py-3 font-semibold">Mã đơn / Khách hàng</th>
            <th className="px-4 py-3 font-semibold">Ngày tạo</th>
            <th className="px-4 py-3 font-semibold">Trạng thái đơn</th>
            <th className="px-4 py-3 font-semibold">Thanh toán</th>
            <th className="px-4 py-3 text-right font-semibold">Tổng tiền</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <TableStateRow colSpan={COLUMN_COUNT}>Đang tải đơn hàng…</TableStateRow>
          ) : orders.length === 0 ? (
            <TableStateRow colSpan={COLUMN_COUNT}>Chưa có đơn hàng phù hợp.</TableStateRow>
          ) : (
            orders.map((order, index) => (
              <OrderRow key={order._id} order={order} striped={index % 2 === 1} onSelect={onSelect} />
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

function OrderRow({
  order,
  striped,
  onSelect,
}: {
  order: AdminOrder;
  striped: boolean;
  onSelect: (order: AdminOrder) => void;
}) {
  return (
    <tr className={`border-b border-[#f0f0f1] hover:bg-[#f6f7f7] ${striped ? "bg-[#fcfcfc]" : ""}`}>
      <td className="px-4 py-3">
        <button
          type="button"
          onClick={() => onSelect(order)}
          className="font-semibold text-[#2271b1] hover:text-[#135e96] hover:underline"
        >
          {order.code || order._id}
        </button>
        <div className="mt-1 text-[#646970]">{order.shippingAddress?.receiver || "Khách hàng"}</div>
        <div className="text-xs text-[#8c8f94]">{order.shippingAddress?.phone || "—"}</div>
      </td>
      <td className="px-4 py-3 text-[#50575e]">{formatDateTime(order.createdAt)}</td>
      <td className="px-4 py-3 text-[#50575e]">{orderStatusLabel(order.status)}</td>
      <td className="px-4 py-3">
        <PaymentBadge status={order.paymentStatus} />
        {order.manualReview && <div className="mt-1 text-xs font-medium text-[#b26200]">Cần kiểm tra</div>}
      </td>
      <td className="px-4 py-3 text-right font-semibold text-[#1d2327]">{money.format(order.totalPrice || 0)}</td>
    </tr>
  );
}
