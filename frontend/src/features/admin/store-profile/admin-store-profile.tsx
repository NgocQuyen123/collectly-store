"use client";

import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import { adminFieldClassName, adminPrimaryButtonClassName } from "../components/form-styles";
import { useStoreProfileForm } from "./hooks/useStoreProfileForm";

const FIELDS = [
  { key: "name", label: "Đơn vị bán hàng *", maxLength: 200 },
  { key: "taxCode", label: "Mã số thuế", maxLength: 14, hint: "10 chữ số, hoặc dạng 0123456789-001" },
  { key: "address", label: "Địa chỉ", maxLength: 300 },
  { key: "phone", label: "Điện thoại", maxLength: 30 },
  { key: "email", label: "Email", maxLength: 200 },
  { key: "bankAccount", label: "Số tài khoản", maxLength: 200, hint: "Ví dụ: 0123456789 - Ngân hàng TPBank" },
] as const;

/** Thông tin người bán in trên hóa đơn (chỉ admin). */
export function AdminStoreProfile() {
  const form = useStoreProfileForm();

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Thông tin người bán"
        description="Hiển thị trên hóa đơn của khách và quản trị. Mục để trống sẽ in thành dòng chấm."
      />
      {form.error && <AdminAlert>{form.error}</AdminAlert>}
      {form.action.notice && (
        <AdminAlert tone={form.action.notice.tone} onDismiss={form.action.clear}>
          {form.action.notice.text}
        </AdminAlert>
      )}
      {!form.value && !form.error && <p className="text-[13px] text-[#646970]">Đang tải…</p>}
      {form.value && (
        <form
          className="space-y-4 border border-[#c3c4c7] bg-white p-5 text-[13px]"
          onSubmit={(event) => {
            event.preventDefault();
            void form.save();
          }}
        >
          <div className="grid gap-4 md:grid-cols-2">
            {FIELDS.map((field) => (
              <AdminField key={field.key} label={field.label} hint={"hint" in field ? field.hint : undefined}>
                <input
                  className={adminFieldClassName}
                  maxLength={field.maxLength}
                  required={field.key === "name"}
                  type={field.key === "email" ? "email" : "text"}
                  value={form.value?.[field.key] ?? ""}
                  onChange={(event) => form.set({ [field.key]: event.target.value })}
                />
              </AdminField>
            ))}
          </div>
          <button type="submit" className={adminPrimaryButtonClassName} disabled={form.action.busy}>
            {form.action.busy ? "Đang lưu…" : "Lưu thông tin"}
          </button>
        </form>
      )}
    </div>
  );
}
