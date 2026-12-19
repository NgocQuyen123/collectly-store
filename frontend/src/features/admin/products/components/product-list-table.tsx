import type { ReactNode } from "react";
import { AdminTable } from "../../components/admin-table";
import type { AdminProductRow } from "../types";
import { ProductRow } from "./product-row";

type ProductListTableProps = {
  rows: AdminProductRow[];
  loading: boolean;
  busy: boolean;
  selected: string[];
  onToggle: (id: string) => void;
  onToggleAll: () => void;
  onEdit: (id: string) => void;
  onDuplicate: (row: AdminProductRow) => void;
  onDelete: (row: AdminProductRow) => void;
  footer: ReactNode;
};

/** Bảng sản phẩm có ô chọn nhiều; ô đầu bảng chọn / bỏ chọn cả trang hiện tại. */
export function ProductListTable({
  rows,
  loading,
  busy,
  selected,
  onToggle,
  onToggleAll,
  onEdit,
  onDuplicate,
  onDelete,
  footer,
}: ProductListTableProps) {
  const allChecked = rows.length > 0 && rows.every((row) => selected.includes(row._id));
  return (
    <AdminTable
      loading={loading}
      rowCount={rows.length}
      empty="Không tìm thấy sản phẩm nào phù hợp."
      minWidth={980}
      footer={footer}
      columns={[
        {
          label: (
            <input type="checkbox" aria-label="Chọn tất cả trên trang" checked={allChecked} onChange={onToggleAll} />
          ),
          className: "w-8",
        },
        { label: "Ảnh", className: "w-16" },
        { label: "Sản phẩm" },
        { label: "Danh mục" },
        { label: "Giá bán" },
        { label: "Tồn kho" },
        { label: "Đã bán", className: "text-right" },
        { label: "Trạng thái" },
      ]}
    >
      {rows.map((row) => (
        <ProductRow
          key={row._id}
          product={row}
          checked={selected.includes(row._id)}
          busy={busy}
          onToggle={() => onToggle(row._id)}
          onEdit={() => onEdit(row._id)}
          onDuplicate={() => onDuplicate(row)}
          onDelete={() => onDelete(row)}
        />
      ))}
    </AdminTable>
  );
}
