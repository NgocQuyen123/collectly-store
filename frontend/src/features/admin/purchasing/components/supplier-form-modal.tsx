"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { AdminAlert } from "../../components/admin-alert";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminTextareaClassName,
} from "../../components/form-styles";
import { createSupplier, updateSupplier } from "../api";
import type { Supplier, SupplierInput } from "../types";

const FIELDS = [
  { key: "name", label: "Tên nhà cung cấp *", maxLength: 200 },
  { key: "phone", label: "Điện thoại", maxLength: 30 },
  { key: "email", label: "Email", maxLength: 200 },
  { key: "taxCode", label: "Mã số thuế", maxLength: 20 },
  { key: "address", label: "Địa chỉ", maxLength: 300 },
] as const;

const toInput = (supplier?: Supplier): SupplierInput => ({
  name: supplier?.name ?? "",
  phone: supplier?.phone ?? "",
  email: supplier?.email ?? "",
  address: supplier?.address ?? "",
  taxCode: supplier?.taxCode ?? "",
  note: supplier?.note ?? "",
});

/** Thêm / sửa nhà cung cấp. */
export function SupplierFormModal({
  supplier,
  onClose,
  onSaved,
}: {
  supplier?: Supplier;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [value, setValue] = useState<SupplierInput>(() => toInput(supplier));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!value.name.trim()) return setError("Vui lòng nhập tên nhà cung cấp.");
    setSaving(true);
    setError("");
    try {
      if (supplier) await updateSupplier(supplier._id, value);
      else await createSupplier(value);
      onSaved(supplier ? `Đã cập nhật ${value.name.trim()}.` : `Đã thêm nhà cung cấp ${value.name.trim()}.`);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      title={supplier ? "Sửa nhà cung cấp" : "Thêm nhà cung cấp"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Huỷ
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={saving} onClick={() => void submit()}>
            {saving ? "Đang lưu…" : "Lưu"}
          </button>
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <AdminField key={field.key} label={field.label}>
            <input
              className={adminFieldClassName}
              maxLength={field.maxLength}
              type={field.key === "email" ? "email" : "text"}
              value={value[field.key]}
              onChange={(event) => setValue((current) => ({ ...current, [field.key]: event.target.value }))}
            />
          </AdminField>
        ))}
      </div>
      <AdminField label="Ghi chú">
        <textarea
          className={adminTextareaClassName}
          maxLength={500}
          value={value.note}
          onChange={(event) => setValue((current) => ({ ...current, note: event.target.value }))}
        />
      </AdminField>
      {error && <AdminAlert>{error}</AdminAlert>}
    </AdminModal>
  );
}
