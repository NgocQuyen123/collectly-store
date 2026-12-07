import type { ReactNode } from "react";

const toneClassName = {
  error: "border-[#d63638]",
  warning: "border-[#dba617]",
  success: "border-[#00a32a]",
  info: "border-[#2271b1]",
} as const;

type AdminAlertProps = {
  tone?: keyof typeof toneClassName;
  className?: string;
  /** Có thì hiện nút × để đóng thông báo. */
  onDismiss?: () => void;
  children: ReactNode;
};

/** Thông báo kiểu WordPress: viền trái màu theo mức độ. */
export function AdminAlert({ tone = "error", className = "mb-4", onDismiss, children }: AdminAlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`${className} flex items-center justify-between gap-3 border-l-4 ${toneClassName[tone]} bg-white px-4 py-3 text-[13px] text-[#3c434a] shadow-xs`}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {onDismiss && (
        <button
          type="button"
          aria-label="Đóng thông báo"
          onClick={onDismiss}
          className="cursor-pointer text-xs text-[#8c8f94] hover:text-[#1d2327]"
        >
          ×
        </button>
      )}
    </div>
  );
}
