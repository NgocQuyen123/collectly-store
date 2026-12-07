import type { ReactNode } from "react";

type AdminPageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

/** Tiêu đề trang quản trị kèm mô tả và vùng nút thao tác bên phải. */
export function AdminPageHeader({ title, description, actions }: AdminPageHeaderProps) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-[23px] font-normal text-[#1d2327]">{title}</h1>
        {description && <p className="mt-1 text-[13px] text-[#646970]">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
