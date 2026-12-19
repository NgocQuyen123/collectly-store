import type { ReactNode } from "react";

/** Dòng "nhãn — giá trị" trong các hộp thông tin đơn. */
export function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1">
      <span className="shrink-0 text-[#646970]">{label}</span>
      <span className="min-w-0 break-words text-right">{children}</span>
    </div>
  );
}
