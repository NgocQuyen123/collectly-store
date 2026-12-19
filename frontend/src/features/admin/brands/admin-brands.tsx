"use client";

import { useState } from "react";
import type { Brand } from "@/features/products/types";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminRowActionClassName } from "../components/form-styles";
import { useAdminAction } from "../hooks/useAdminAction";
import { useConfirm } from "../hooks/useConfirm";
import { deleteBrand, getAdminBrands } from "./api";
import { BrandFormModal } from "./components/brand-form-modal";

/** Thương hiệu (UC33 mở rộng): CRUD + logo. Thương hiệu còn sản phẩm thì không xoá được. */
export function AdminBrands() {
  const query = useApiQuery("admin-brands", getAdminBrands);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const [editing, setEditing] = useState<Brand | "new" | null>(null);
  const brands = query.data ?? [];

  async function remove(brand: Brand) {
    const ok = await confirm({
      title: "Xoá thương hiệu",
      message: `Xoá thương hiệu “${brand.name}”?`,
      confirmLabel: "Xoá",
      danger: true,
    });
    if (!ok) return;
    void action.run(() => deleteBrand(brand._id), "Đã xoá thương hiệu.").then((result) => {
      if (result) query.reload();
    });
  }

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Thương hiệu"
        description="Thương hiệu dùng để lọc sản phẩm ở cửa hàng."
        actions={
          <button type="button" className={adminPrimaryButtonClassName} onClick={() => setEditing("new")}>
            Thêm thương hiệu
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
        rowCount={brands.length}
        empty="Chưa có thương hiệu."
        minWidth={640}
        columns={[{ label: "Logo", className: "w-20" }, { label: "Tên" }, { label: "Slug" }, { label: "Mô tả" }]}
      >
        {brands.map((brand) => (
          <tr key={brand._id}>
            <Td>
              {brand.logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={brand.logo} alt="" className="h-10 w-10 object-contain" />
              ) : (
                <span className="text-[#a7aaad]">—</span>
              )}
            </Td>
            <Td>
              <button type="button" className="font-semibold text-[#2271b1] hover:underline" onClick={() => setEditing(brand)}>
                {brand.name}
              </button>
              <div className="flex gap-2">
                <button type="button" className={adminRowActionClassName} onClick={() => setEditing(brand)}>
                  Sửa
                </button>
                <span className="text-[#c3c4c7]">|</span>
                <button type="button" className="text-[12px] text-[#b32d2e] hover:underline" disabled={action.busy} onClick={() => void remove(brand)}>
                  Xoá
                </button>
              </div>
            </Td>
            <Td className="font-mono text-[12px]">{brand.slug}</Td>
            <Td className="max-w-[360px] text-[12px] text-[#50575e]">{brand.description}</Td>
          </tr>
        ))}
      </AdminTable>
      {editing && (
        <BrandFormModal
          brand={editing === "new" ? null : editing}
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
