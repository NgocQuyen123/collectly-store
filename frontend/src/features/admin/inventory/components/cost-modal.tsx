"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { money } from "@/lib/format";
import { AdminAlert } from "../../components/admin-alert";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { setStockCost } from "../api";
import { marginPercent, type StockRow } from "../types";

/** Nhập giá vốn tay cho một biến thể (hàng tồn từ trước khi có phiếu nhập); phiếu nhập sau đó tính bình quân tiếp. */
export function CostModal({
  row,
  onClose,
  onDone,
}: {
  row: StockRow;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [value, setValue] = useState(row.costPrice === undefined ? "" : String(row.costPrice));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const cost = Number(value);
  const valid = value.trim() !== "" && Number.isSafeInteger(cost) && cost >= 0;
  const margin = valid ? marginPercent(row.price, cost) : undefined;

  const submit = async () => {
    if (!valid) return setError("Giá vốn phải là số nguyên không âm (VND).");
    setSaving(true);
    setError("");
    try {
      await setStockCost({ productId: row.productId, sku: row.sku, costPrice: cost });
      onDone(`Đã cập nhật giá vốn ${row.sku}: ${money.format(cost)}.`);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      title={`Giá vốn — ${row.name}`}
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
        SKU <strong>{row.sku}</strong> · giá bán <strong>{money.format(row.price)}</strong> · tồn{" "}
        <strong>{row.stock}</strong>
      </p>
      <AdminField
        label="Giá vốn 1 sản phẩm (VND)"
        hint="Dùng cho hàng tồn trước khi có phiếu nhập. Phiếu nhập mới sẽ tự tính lại giá vốn bình quân."
      >
        <input
          className={adminFieldClassName}
          type="number"
          min={0}
          step={1000}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </AdminField>
      {margin !== undefined && (
        <p className={margin < 0 ? "text-[#d63638]" : "text-[#50575e]"}>
          Lãi gộp mỗi sản phẩm: <strong>{money.format(row.price - cost)}</strong> ({margin}% giá bán)
        </p>
      )}
      {error && <AdminAlert>{error}</AdminAlert>}
    </AdminModal>
  );
}
