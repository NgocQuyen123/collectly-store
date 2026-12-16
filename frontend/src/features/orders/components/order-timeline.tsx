import { formatDateTime } from "@/lib/format";
import { ORDER_STATUS_LABELS, PROGRESS_STEPS, stepDone } from "../order-labels";
import type { Order, OrderStatus } from "../types";

type TimelineEntry = { key: string; title: string; note?: string; at: string };

/** Gộp lịch sử trạng thái đơn và hành trình ViettelPost, mới nhất lên đầu. */
function entries(order: Order): TimelineEntry[] {
  const history = (order.statusHistory ?? []).map((entry, index) => ({
    key: `s${index}`,
    title: ORDER_STATUS_LABELS[entry.status as OrderStatus] ?? entry.status,
    note: entry.note,
    at: entry.at,
  }));
  const tracking = (order.shipment?.events ?? []).map((event, index) => ({
    key: `e${index}`,
    title: event.statusName ?? `Mã trạng thái ${event.statusCode}`,
    note: event.note,
    at: event.at,
  }));
  return [...history, ...tracking].sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
}

export function OrderProgress({ status }: { status: OrderStatus }) {
  if (["cancelled", "returning", "returned"].includes(status)) return null;
  return (
    <div className="progress-steps" aria-label="Tiến trình đơn hàng">
      {PROGRESS_STEPS.map((step) => (
        <div key={step.status} className={stepDone(status, step.status) ? "done" : ""}>
          {step.label}
        </div>
      ))}
    </div>
  );
}

export function OrderTimeline({ order }: { order: Order }) {
  const list = entries(order);
  if (!list.length) return null;
  return (
    <ol className="timeline">
      {list.map((entry, index) => (
        <li key={entry.key} className={index === 0 ? "current" : ""}>
          <strong>{entry.title}</strong>
          {entry.note && <div className="small muted">{entry.note}</div>}
          <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
        </li>
      ))}
    </ol>
  );
}
