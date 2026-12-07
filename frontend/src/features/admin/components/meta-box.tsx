import type { ReactNode } from "react";

type MetaBoxProps = {
  title: ReactNode;
  children: ReactNode;
  /** Thanh nút ở đáy hộp (nền xám). */
  footer?: ReactNode;
  bodyClassName?: string;
};

/** Hộp có tiêu đề ở cột phải của form quản trị (Đăng bài, Danh mục, Xem trước…). */
export function MetaBox({ title, children, footer, bodyClassName = "p-4" }: MetaBoxProps) {
  return (
    <div className="border border-[#c3c4c7] bg-white shadow-xs">
      <div className="border-b border-[#dcdcde] px-4 py-3 text-[13px] font-semibold text-[#1d2327]">{title}</div>
      <div className={bodyClassName}>{children}</div>
      {footer && (
        <div className="flex items-center justify-between border-t border-[#dcdcde] bg-[#f6f7f7] px-4 py-3">
          {footer}
        </div>
      )}
    </div>
  );
}
