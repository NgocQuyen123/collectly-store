import type { ProductShelf } from "@/features/store/types";
import { AdminTable, Td } from "../../components/admin-table";
import { adminRowActionClassName } from "../../components/form-styles";

type Props = {
  shelves: ProductShelf[];
  loading: boolean;
  busy: boolean;
  onMove: (index: number, delta: -1 | 1) => void;
  onToggle: (shelf: ProductShelf) => void;
  onEdit: (shelf: ProductShelf) => void;
  onRemove: (shelf: ProductShelf) => void;
};

const arrowClassName =
  "grid h-6 w-6 place-items-center border border-[#c3c4c7] bg-white text-[11px] text-[#2c3338] hover:border-[#2271b1] hover:text-[#2271b1] disabled:cursor-default disabled:opacity-40";

/** Các kệ theo đúng thứ tự từ trên xuống trên trang Cửa Hàng: ↑↓ đổi thứ tự, ẩn/hiện, sửa, xoá. */
export function ShelvesTable({ shelves, loading, busy, ...actions }: Props) {
  return (
    <AdminTable
      loading={loading}
      rowCount={shelves.length}
      empty="Chưa có kệ sản phẩm. Bấm “Thêm kệ” để bắt đầu."
      columns={[
        { label: "Thứ tự", className: "w-24" },
        { label: "Tiêu đề" },
        { label: "Nội dung" },
        { label: "Hiển thị", className: "w-28" },
      ]}
    >
      {shelves.map((shelf, index) => (
        <tr key={shelf.key} className={shelf.isActive ? "" : "opacity-60"}>
          <Td>
            <div className="flex items-center gap-1">
              <span className="w-5 text-right text-[12px] text-[#646970]">{index + 1}</span>
              <button
                type="button"
                className={arrowClassName}
                aria-label={`Đưa “${shelf.title}” lên trên`}
                disabled={busy || index === 0}
                onClick={() => actions.onMove(index, -1)}
              >
                ↑
              </button>
              <button
                type="button"
                className={arrowClassName}
                aria-label={`Đưa “${shelf.title}” xuống dưới`}
                disabled={busy || index === shelves.length - 1}
                onClick={() => actions.onMove(index, 1)}
              >
                ↓
              </button>
            </div>
          </Td>
          <Td>
            <button
              type="button"
              className="text-left font-semibold text-[#2271b1] hover:underline"
              onClick={() => actions.onEdit(shelf)}
            >
              {shelf.title}
            </button>
            {shelf.subtitle && <div className="text-[12px] text-[#646970]">{shelf.subtitle}</div>}
            <div className="flex gap-2">
              <button type="button" className={adminRowActionClassName} onClick={() => actions.onEdit(shelf)}>
                Sửa
              </button>
              <span className="text-[#c3c4c7]">|</span>
              <button
                type="button"
                className="text-[12px] text-[#b32d2e] hover:underline"
                disabled={busy}
                onClick={() => actions.onRemove(shelf)}
              >
                Xoá
              </button>
            </div>
          </Td>
          <Td>
            <div className="font-semibold">
              {shelf.products.length} sản phẩm
              {shelf.cards?.length ? ` · ${shelf.cards.length} thẻ quảng bá` : ""}
            </div>
            <div className="max-w-md truncate text-[12px] text-[#646970]">
              {shelf.products.map((product) => product.name).join(", ") || "—"}
            </div>
          </Td>
          <Td>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={shelf.isActive}
                disabled={busy}
                onChange={() => actions.onToggle(shelf)}
              />
              {shelf.isActive ? "Hiện" : "Ẩn"}
            </label>
          </Td>
        </tr>
      ))}
    </AdminTable>
  );
}
