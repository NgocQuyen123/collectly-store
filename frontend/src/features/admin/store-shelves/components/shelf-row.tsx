import type { ReactNode } from "react";
import { Img } from "@/components/ui/img";

type Props = {
  position?: number;
  image?: string;
  missingImage: string;
  badge?: string;
  title: string;
  detail?: string;
  warning?: string;
  highlighted?: boolean;
  children: ReactNode;
};

/** Một dòng trong danh sách sản phẩm / nội dung kệ: số thứ tự, ảnh nhỏ, tên, thông tin phụ, nút thao tác. */
export function ShelfRow({
  position,
  image,
  missingImage,
  badge,
  title,
  detail,
  warning,
  highlighted,
  children,
}: Props) {
  return (
    <li
      className={`flex items-center gap-3 border-b border-[#f0f0f1] px-3 py-2 last:border-b-0 ${highlighted ? "bg-[#f0f6fc]" : ""}`}
    >
      {position !== undefined && <span className="w-5 text-right text-[12px] text-[#646970]">{position}</span>}
      <span className="grid h-10 w-10 shrink-0 place-items-center overflow-hidden border border-[#dcdcde] bg-white">
        {image ? (
          <Img src={image} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="px-0.5 text-center text-[9px] leading-tight text-[#b32d2e]">{missingImage}</span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          {badge && (
            <span className="shrink-0 rounded-[2px] bg-[#2271b1] px-1 text-[10px] font-semibold uppercase text-white">
              {badge}
            </span>
          )}
          <span className="truncate font-semibold text-[#1d2327]">{title}</span>
        </span>
        <span className="text-[12px] text-[#646970]">
          {detail}
          {warning && <span className="ml-2 text-[#b32d2e]">· {warning}</span>}
        </span>
      </span>
      {children}
    </li>
  );
}
