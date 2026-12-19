"use client";

import Link from "next/link";
import { money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminField } from "../components/admin-field";
import { AdminPageHeader } from "../components/admin-page-header";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminTextareaClassName,
} from "../components/form-styles";
import { MetaBox } from "../components/meta-box";
import { VariantSearchBox } from "../components/variant-search-box";
import { searchReceiptVariants } from "./api";
import { ReceiptLinesTable } from "./components/receipt-lines-table";
import { useReceiptForm } from "./hooks/useReceiptForm";

/** Tạo phiếu nhập kho: cộng tồn kho và tính lại giá vốn bình quân cho từng phiên bản. */
export function AdminStockReceiptForm() {
  const form = useReceiptForm();

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Tạo phiếu nhập kho"
        description="Phiếu đã lưu không sửa được; nhập sai thì điều chỉnh lại ở Tồn kho."
        actions={
          <Link href="/admin/stock-receipts" className={adminSecondaryButtonClassName}>
            ← Danh sách phiếu nhập
          </Link>
        }
      />
      {form.action.notice && (
        <AdminAlert tone={form.action.notice.tone} onDismiss={form.action.clear}>
          {form.action.notice.text}
        </AdminAlert>
      )}
      {form.suppliersError && <AdminAlert>{form.suppliersError}</AdminAlert>}
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <MetaBox title="Thêm sản phẩm">
            <VariantSearchBox
              name="receipt-variants"
              search={searchReceiptVariants}
              onPick={form.addLine}
              selected={form.selected}
              meta={(row) =>
                row.costPrice === undefined ? (
                  <span className="block text-[#996800]">chưa có giá vốn</span>
                ) : (
                  <span className="block text-[#646970]">vốn {money.format(row.costPrice)}</span>
                )
              }
            />
          </MetaBox>
          <ReceiptLinesTable
            lines={form.lines}
            totals={form.totals}
            onChange={form.updateLine}
            onRemove={form.removeLine}
          />
        </div>
        <div className="space-y-4">
          <MetaBox
            title="Thông tin phiếu"
            footer={
              <button
                type="button"
                className={`${adminPrimaryButtonClassName} w-full`}
                disabled={form.action.busy || form.lines.length === 0}
                onClick={() => void form.submit()}
              >
                {form.action.busy ? "Đang nhập kho…" : `Nhập kho (${form.totals.quantity} sản phẩm)`}
              </button>
            }
          >
            <div className="space-y-3">
              <AdminField
                label="Nhà cung cấp"
                hint={
                  <Link href="/admin/suppliers" className="text-[#2271b1] hover:underline">
                    Quản lý nhà cung cấp
                  </Link>
                }
              >
                <select
                  className={adminFieldClassName}
                  value={form.supplierId}
                  onChange={(event) => form.setSupplierId(event.target.value)}
                >
                  <option value="">— Không chọn —</option>
                  {form.suppliers.map((supplier) => (
                    <option key={supplier._id} value={supplier._id}>
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </AdminField>
              <AdminField label="Ngày nhận hàng">
                <input
                  className={adminFieldClassName}
                  type="date"
                  max={form.today}
                  value={form.receivedAt}
                  onChange={(event) => form.setReceivedAt(event.target.value)}
                />
              </AdminField>
              <AdminField label="Ghi chú">
                <textarea
                  className={adminTextareaClassName}
                  maxLength={500}
                  placeholder="Số hoá đơn nhà cung cấp, người giao…"
                  value={form.note}
                  onChange={(event) => form.setNote(event.target.value)}
                />
              </AdminField>
              <p className="border-t border-[#f0f0f1] pt-3 text-[13px]">
                Tổng tiền hàng: <strong>{money.format(form.totals.cost)}</strong>
              </p>
            </div>
          </MetaBox>
        </div>
      </div>
    </div>
  );
}
