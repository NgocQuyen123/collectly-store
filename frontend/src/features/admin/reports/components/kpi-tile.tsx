/** Ô số liệu chính kèm % thay đổi so với kỳ trước (mũi tên + chữ, không chỉ dựa vào màu). */
export function KpiTile({
  label,
  value,
  change,
  invert,
}: {
  label: string;
  value: string;
  change: number | null;
  /** Chỉ số "càng thấp càng tốt" (đơn huỷ). */
  invert?: boolean;
}) {
  const good = change === null || change === 0 ? null : invert ? change < 0 : change > 0;
  return (
    <div className="border border-[#c3c4c7] bg-white p-4 shadow-xs">
      <div className="text-[13px] text-[#50575e]">{label}</div>
      <div className="mt-1 text-[24px] font-semibold text-[#1d2327]">{value}</div>
      <div
        className={`mt-1 text-[12px] ${good === null ? "text-[#646970]" : good ? "text-[#008a20]" : "text-[#d63638]"}`}
      >
        {change === null
          ? "Chưa có kỳ trước"
          : `${change > 0 ? "▲" : change < 0 ? "▼" : "■"} ${Math.abs(change).toFixed(1)}% so với kỳ trước`}
      </div>
    </div>
  );
}
