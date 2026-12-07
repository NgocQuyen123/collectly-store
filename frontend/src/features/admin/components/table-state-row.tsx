import type { ReactNode } from "react";

/** Một dòng chiếm toàn bộ bảng, dùng cho trạng thái "đang tải" / "trống". */
export function TableStateRow({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-12 text-center text-[#646970]">
        {children}
      </td>
    </tr>
  );
}
