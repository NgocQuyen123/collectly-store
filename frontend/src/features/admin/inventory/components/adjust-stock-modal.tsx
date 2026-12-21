"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { AdminAlert } from "../../components/admin-alert";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { adjustStock } from "../api";
import type { StockRow } from "../types";

/** Nhập hàng (+) hoặc điều chỉnh (±) tồn kho một biến thể, bắt buộc ghi lý do (UC26). */
export function AdjustStockModal({ row, onClose, onDone }: { row: StockRow; onClose: () => void; onDone: (message: string) => void }) {
  const [type, setType] = useState<"import" | "adjust">("import");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const amount = Number(quantity);

  const submit = async () => {
    if (!Number.isInteger(amount) || amount === 0) return setError("Số lượng phải là số nguyên khác 0.");
    if (type === "import" && amount < 0) return setError("Số lượng nhập phải lớn hơn 0.");
    if (row.stock + amount < 0) return setError("Tồn kho sau điều chỉnh không được âm.");
    if (!note.trim()) return setError("Vui lòng nhập ghi chú / lý do.");
    setSaving(true);
    setError("");
    try {
      const result = await adjustStock({ productId: row.productId, sku: row.sku, type, quantity: amount, note: note.trim() });
      onDone(`Đã cập nhật ${row.sku}: tồn kho mới ${result.stock}.`);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      title={`Cập nhật tồn kho — ${row.name}`}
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
      <p className="text-[#50575e]">
        SKU <strong>{row.sku}</strong> · tồn hiện tại <strong>{row.stock}</strong>
        {Number.isInteger(amount) && amount !== 0 && <> → sau khi lưu: <strong>{row.stock + amount}</strong></>}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Loại">
          <select className={adminFieldClassName} value={type} onChange={(event) => setType(event.target.value as "import" | "adjust")}>
            <option value="import">Nhập hàng (+)</option>
            <option value="adjust">Điều chỉnh (±, kiểm kê)</option>
          </select>
        </AdminField>
        <AdminField label="Số lượng" hint={type === "adjust" ? "Nhập số âm để giảm" : undefined}>
          <input className={adminFieldClassName} type="number" step={1} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
        </AdminField>
      </div>
      <AdminField label="Ghi chú / lý do">
        <input className={adminFieldClassName} maxLength={300} value={note} placeholder="VD: Nhập lô hàng PO-0125" onChange={(event) => setNote(event.target.value)} />
      </AdminField>
      {error && <AdminAlert>{error}</AdminAlert>}
    </AdminModal>
  );
}
