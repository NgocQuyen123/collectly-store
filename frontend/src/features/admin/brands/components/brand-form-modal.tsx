"use client";

import type { Brand } from "@/features/products/types";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { LibraryPickButton } from "../../media/components/library-pick-button";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminTextareaClassName,
} from "../../components/form-styles";
import { useBrandForm } from "../hooks/useBrandForm";

type Props = { brand: Brand | null; onClose: () => void; onSaved: (message: string) => void };

export function BrandFormModal({ brand, onClose, onSaved }: Props) {
  const form = useBrandForm(brand, onSaved);
  return (
    <AdminModal
      title={brand ? "Sửa thương hiệu" : "Thêm thương hiệu"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={Boolean(form.busy)}
            onClick={() => void form.submit()}
          >
            {form.busy || (brand ? "Cập nhật" : "Thêm thương hiệu")}
          </button>
        </>
      }
    >
      {form.error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{form.error}</p>}
      <AdminField label="Tên *">
        <input
          className={adminFieldClassName}
          value={form.values.name}
          maxLength={120}
          onChange={(event) => form.setName(event.target.value)}
        />
      </AdminField>
      <AdminField label="Slug *" hint="Dùng trong đường dẫn lọc sản phẩm.">
        <input
          className={adminFieldClassName}
          value={form.values.slug}
          maxLength={120}
          onChange={(event) => form.setSlug(event.target.value)}
        />
      </AdminField>
      <AdminField label="Logo">
        <div className="flex items-center gap-3">
          {form.values.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.values.logo} alt="Logo" className="h-14 w-14 border border-[#dcdcde] object-contain" />
          ) : (
            <span className="grid h-14 w-14 place-items-center border border-dashed border-[#c3c4c7] text-[11px] text-[#646970]">
              Chưa có
            </span>
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="text-[12px] file:mr-2 file:cursor-pointer file:rounded-[2px] file:border file:border-solid file:border-[#2271b1] file:bg-white file:px-2.5 file:py-1 file:text-[12px] file:font-medium file:text-[#2271b1] hover:file:bg-[#f0f6fc]"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void form.uploadLogo(file);
              event.target.value = "";
            }}
          />
          <LibraryPickButton label="Thư viện…" onSelect={(url) => form.patch({ logo: url })} />
          {form.values.logo && (
            <button
              type="button"
              className="text-[12px] text-[#b32d2e] hover:underline"
              onClick={() => form.patch({ logo: "" })}
            >
              Gỡ logo
            </button>
          )}
        </div>
      </AdminField>
      <AdminField label="Mô tả">
        <textarea
          className={adminTextareaClassName}
          value={form.values.description}
          maxLength={2000}
          onChange={(event) => form.patch({ description: event.target.value })}
        />
      </AdminField>
    </AdminModal>
  );
}
