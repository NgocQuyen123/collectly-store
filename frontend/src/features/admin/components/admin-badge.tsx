import type { ReactNode } from "react";

export const badgeToneClassName = {
  gray: "bg-[#f0f0f1] text-[#50575e]",
  blue: "bg-[#f0f6fc] text-[#2271b1]",
  green: "bg-[#edfaef] text-[#008a20]",
  yellow: "bg-[#fcf9e8] text-[#996800]",
  red: "bg-[#fcf0f1] text-[#d63638]",
} as const;

export type BadgeTone = keyof typeof badgeToneClassName;

export function AdminBadge({ tone = "gray", children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[12px] font-medium ${badgeToneClassName[tone]}`}>{children}</span>;
}
