import type { ReactNode } from "react";
import { adminLabelClassName } from "./form-styles";

/** Một ô form: nhãn, nội dung, gợi ý / lỗi. */
export function AdminField({ label, hint, error, children }: { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={adminLabelClassName}>{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-[12px] text-[#646970]">{hint}</span>}
      {error && <span className="mt-1 block text-[12px] text-[#d63638]">{error}</span>}
    </label>
  );
}
