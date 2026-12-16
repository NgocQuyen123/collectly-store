"use client";

import type { ProductShelf } from "@/features/store/types";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { useShelfCardEditor } from "../hooks/useShelfCardEditor";
import { useStoreShelfForm } from "../hooks/useStoreShelfForm";
import { ShelfManualContent } from "./shelf-manual-content";

type Props = { shelf: ProductShelf | null; onClose: () => void; onSaved: (message: string) => void };

/** Tạo / sửa kệ sản phẩm trên trang Cửa Hàng: sản phẩm + thẻ quảng bá, sắp thứ tự tuỳ ý. */
export function ShelfFormModal({ shelf, onClose, onSaved }: Props) {
  const { form, patch, addProduct, removeItem, moveItemAt, placeCard, submit, busy, error } = useStoreShelfForm(
    shelf,
    onSaved,
  );
  const cardEditor = useShelfCardEditor(placeCard);
  const editingCard = Boolean(cardEditor.editing);

  return (
    <AdminModal
      wide
      title={shelf ? "Sửa kệ sản phẩm" : "Thêm kệ sản phẩm"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={busy || editingCard}
            title={editingCard ? "Hãy thêm hoặc huỷ thẻ đang soạn trước" : undefined}
            onClick={() => void submit()}
          >
            {busy ? "Đang lưu…" : "Lưu kệ"}
          </button>
        </>
      }
    >
      {error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Tiêu đề *" hint="Phần chữ đậm, vd: Sản phẩm mới nhất.">
          <input
            className={adminFieldClassName}
            value={form.title}
            maxLength={80}
            onChange={(event) => patch({ title: event.target.value })}
          />
        </AdminField>
        <AdminField label="Phụ đề" hint="Phần chữ xám nối sau tiêu đề.">
          <input
            className={adminFieldClassName}
            value={form.subtitle}
            maxLength={160}
            onChange={(event) => patch({ subtitle: event.target.value })}
          />
        </AdminField>
      </div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(event) => patch({ isActive: event.target.checked })}
        />
        Hiển thị trên trang Cửa Hàng
      </label>
      <ShelfManualContent
        items={form.items}
        cardEditor={cardEditor}
        onAddProduct={addProduct}
        onMove={moveItemAt}
        onRemove={removeItem}
      />
    </AdminModal>
  );
}
