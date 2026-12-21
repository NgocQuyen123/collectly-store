import { formatDateTime } from "@/lib/format";
import { MetaBox } from "../../components/meta-box";
import { ORDER_STATUS_TEXT } from "../order-labels";
import type { AdminOrderDetail } from "../types";

/** Lịch sử trạng thái và hành trình ViettelPost, mới nhất ở trên. */
export function OrderHistoryBox({ order }: { order: AdminOrderDetail }) {
  const entries = [
    ...(order.statusHistory ?? []).map((entry) => ({
      title: ORDER_STATUS_TEXT[entry.status as keyof typeof ORDER_STATUS_TEXT] ?? entry.status,
      at: entry.at,
      by: entry.by,
      note: entry.note,
    })),
    ...(order.shipment?.events ?? []).map((event) => ({
      title: `ViettelPost: ${event.statusName ?? event.statusCode}`,
      at: event.at,
      by: undefined,
      note: event.note,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

  return (
    <MetaBox title="Lịch sử đơn hàng">
      <ol className="space-y-3 border-l border-[#dcdcde] pl-4">
        {entries.map((entry, index) => (
          <li key={index}>
            <div className="font-medium">{entry.title}</div>
            <div className="text-[12px] text-[#646970]">
              {formatDateTime(entry.at)}
              {entry.by ? ` · ${entry.by}` : ""}
            </div>
            {entry.note && <div className="text-[12px]">{entry.note}</div>}
          </li>
        ))}
      </ol>
    </MetaBox>
  );
}
