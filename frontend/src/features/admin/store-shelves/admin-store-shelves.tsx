"use client";

import { useState } from "react";
import type { ProductShelf } from "@/features/store/types";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { useConfirm } from "../hooks/useConfirm";
import { deleteStoreShelf, getAdminStoreShelves } from "./api";
import { ShelfFormModal } from "./components/shelf-form-modal";

/** Kệ sản phẩm trang Cửa Hàng (/cua-hang): chọn sản phẩm và thứ tự hiển thị. */
export function AdminStoreShelves() {
  const query = useApiQuery("admin-store-shelves", getAdminStoreShelves);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<ProductShelf | "new" | null>(null);
  const shelves = query.data ?? [];

  async function remove(shelf: ProductShelf) {
    const id = shelf._id;
    if (!id) return;
    const ok = await confirm({ title: "Xoá kệ", message: `Xoá kệ “${shelf.title}”?`, confirmLabel: "Xoá", danger: true });
    if (!ok) return;
    void action
      .run(() => deleteStoreShelf(id), "Đã xoá kệ sản phẩm.")
      .then((result) => {
        if (result) query.reload();
      });
  }

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Kệ cửa hàng"
        description="Chọn sản phẩm hiển thị trên trang Cửa Hàng. Kệ thứ 1, 2, 3… (theo thứ tự) thay lần lượt các kệ mẫu (Sản phẩm mới nhất, Cá nhân hóa, …); mỗi sản phẩm hiện bằng thẻ lớn với ảnh bìa phủ kín."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Thêm kệ
          </button>
        }
      />
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <AdminTable
        loading={query.loading}
        rowCount={shelves.length}
        empty="Chưa có kệ sản phẩm."
        columns={[
          { label: "Tiêu đề" },
          { label: "Sản phẩm" },
          { label: "Thứ tự", className: "text-right" },
          { label: "Trạng thái" },
        ]}
      >
        {shelves.map((shelf) => (
          <tr key={shelf._id}>
            <Td>
              <button
                type="button"
                className="font-semibold text-[#2271b1] hover:underline"
                onClick={() => setEditing(shelf)}
              >
                {shelf.title}
              </button>
              {shelf.subtitle && <div className="text-[12px] text-[#646970]">{shelf.subtitle}</div>}
              <div className="flex gap-2">
                <button type="button" className={adminRowActionClassName} onClick={() => setEditing(shelf)}>
                  Sửa
                </button>
                <span className="text-[#c3c4c7]">|</span>
                <button
                  type="button"
                  className="text-[12px] text-[#b32d2e] hover:underline"
                  disabled={action.busy}
                  onClick={() => remove(shelf)}
                >
                  Xoá
                </button>
              </div>
            </Td>
            <Td>
              <div className="font-semibold">{shelf.products.length} sản phẩm</div>
              <div className="max-w-md truncate text-[12px] text-[#646970]">
                {shelf.products.map((product) => product.name).join(", ") || "—"}
              </div>
            </Td>
            <Td className="text-right">{shelf.sortOrder}</Td>
            <Td>{shelf.isActive ? <AdminBadge tone="green">Hiển thị</AdminBadge> : <AdminBadge>Ẩn</AdminBadge>}</Td>
          </tr>
        ))}
      </AdminTable>
      {editing && (
        <ShelfFormModal
          shelf={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            action.setNotice({ tone: "success", text: message });
            query.reload();
          }}
        />
      )}
    </div>
  );
}
