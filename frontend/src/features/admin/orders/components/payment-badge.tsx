import { paymentLabels } from "../order-labels";

const colorByStatus: Record<string, string> = {
  paid: "bg-[#edfaef] text-[#008a20]",
  expired: "bg-[#fcf0f1] text-[#d63638]",
};

export function PaymentBadge({ status }: { status: string }) {
  const color = colorByStatus[status] ?? "bg-[#fcf9e8] text-[#996800]";
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
      {paymentLabels[status] ?? status}
    </span>
  );
}
