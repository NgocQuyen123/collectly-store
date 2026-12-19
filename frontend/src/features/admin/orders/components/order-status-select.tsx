import { AdminBadge, badgeToneClassName } from "../../components/admin-badge";
import { adminStatusTargets, ORDER_STATUS_TEXT, ORDER_STATUS_TONE } from "../order-labels";
import type { AdminOrderRow } from "../types";

type Props = { order: AdminOrderRow; busy: boolean; onChange: (target: string) => void };

/**
 * Ô trạng thái ngay trên danh sách: chọn trạng thái sau (kể cả đi tắt tới "Đã giao") để đổi luôn (không cần mở chi tiết).
 * Trạng thái cuối (đã giao, đã huỷ…) không đổi được nên chỉ hiện nhãn.
 */
export function OrderStatusSelect({ order, busy, onChange }: Props) {
  const targets = adminStatusTargets(order);
  const tone = ORDER_STATUS_TONE[order.status];
  if (targets.length === 0)
    return <AdminBadge tone={tone}>{ORDER_STATUS_TEXT[order.status] ?? order.status}</AdminBadge>;
  return (
    <select
      aria-label={`Đổi trạng thái đơn ${order.code ?? ""}`}
      className={`cursor-pointer rounded-full border border-transparent py-0.5 pl-2 pr-1 text-[12px] font-medium outline-none hover:border-[#8c8f94] focus:border-[#2271b1] disabled:opacity-60 ${badgeToneClassName[tone]}`}
      value={order.status}
      disabled={busy}
      onChange={(event) => onChange(event.target.value)}
    >
      <option value={order.status}>{ORDER_STATUS_TEXT[order.status]}</option>
      {targets.map((target) => (
        <option key={target} value={target}>
          → {ORDER_STATUS_TEXT[target]}
        </option>
      ))}
    </select>
  );
}
