import type { ReactNode } from "react";
import { TableStateRow } from "./table-state-row";

export type AdminColumn = { label: ReactNode; className?: string };

type AdminTableProps = {
  columns: AdminColumn[];
  loading?: boolean;
  empty?: string;
  /** Số dòng dữ liệu; 0 → hiện thông báo trống. */
  rowCount: number;
  children: ReactNode;
  minWidth?: number;
  footer?: ReactNode;
};

/** Bảng danh sách kiểu WordPress (widefat striped) trong khung trắng viền xám. */
export function AdminTable({
  columns,
  loading,
  empty = "Không có dữ liệu.",
  rowCount,
  children,
  minWidth = 760,
  footer,
}: AdminTableProps) {
  return (
    <div className="border border-[#c3c4c7] bg-white shadow-xs">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]" style={{ minWidth }}>
          <thead className="bg-white text-[#2c3338]">
            <tr className="border-b border-[#c3c4c7]">
              {columns.map((column, index) => (
                <th key={index} className={`px-3 py-2.5 font-semibold ${column.className ?? ""}`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody
            aria-busy={loading && rowCount > 0}
            className={`[&>tr:nth-child(odd)]:bg-[#f6f7f7] [&>tr]:border-b [&>tr]:border-[#f0f0f1] [&>tr:hover]:bg-[#eef5fb] transition-opacity ${
              loading && rowCount > 0 ? "opacity-50" : ""
            }`}
          >
            {loading && rowCount === 0 ? (
              <TableStateRow colSpan={columns.length}>Đang tải…</TableStateRow>
            ) : rowCount === 0 ? (
              <TableStateRow colSpan={columns.length}>{empty}</TableStateRow>
            ) : (
              children
            )}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  );
}

/** Ô bảng chuẩn. */
export function Td({ children, className = "" }: { children?: ReactNode; className?: string }) {
  return <td className={`px-3 py-2.5 align-top ${className}`}>{children}</td>;
}
