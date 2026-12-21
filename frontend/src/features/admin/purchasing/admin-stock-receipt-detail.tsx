"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { ReactNode } from "react";
import { formatDate, formatDateTime, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../components/form-styles";
import { MetaBox } from "../components/meta-box";
import { getStockReceipt } from "./api";
import { RECEIPT_STATUS_LABELS } from "./types";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p className="flex justify-between gap-3 py-1">
      <span className="text-[#646970]">{label}</span>
      <span className="text-right">{children}</span>
    </p>
  );
}

/** Chi tiết một phiếu nhập kho (chỉ xem; phiếu đã nhập không sửa). */
export function AdminStockReceiptDetail() {
  const params = useSearchParams();
  const id = params.get("id") ?? "";
  const created = params.get("created") === "1";
  const query = useApiQuery(id ? `stock-receipt:${id}` : null, () => getStockReceipt(id));
  const receipt = query.data;

  return (
    <div className="w-full">
      <AdminPageHeader
        title={receipt ? `Phiếu nhập ${receipt.code}` : "Phiếu nhập kho"}
        actions={
          <div className="flex gap-2">
            <Link href="/admin/stock-receipts" className={adminSecondaryButtonClassName}>
              ← Danh sách
            </Link>
            <Link href="/admin/stock-receipts/new" className={adminPrimaryButtonClassName}>
              Tạo phiếu khác
            </Link>
          </div>
        }
      />
      {!id && <AdminAlert>Thiếu mã phiếu nhập.</AdminAlert>}
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {created && receipt?.status === "completed" && (
        <AdminAlert tone="success">Đã nhập kho {receipt.totalQuantity} sản phẩm, giá vốn đã được cập nhật.</AdminAlert>
      )}
      {receipt?.status === "failed" && (
        <AdminAlert>
          Phiếu bị lỗi khi cộng kho: {receipt.failureReason}. Một số dòng có thể đã vào kho — kiểm tra Lịch sử thay đổi
          ở Tồn kho trước khi nhập lại.
        </AdminAlert>
      )}
      {query.loading && !receipt && <p className="text-[13px] text-[#646970]">Đang tải…</p>}
      {receipt && (
        <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <AdminTable
            rowCount={receipt.items.length}
            columns={[
              { label: "Sản phẩm" },
              { label: "Số lượng", className: "text-right" },
              { label: "Giá nhập", className: "text-right" },
              { label: "Thành tiền", className: "text-right" },
            ]}
            footer={
              <div className="flex justify-end gap-6 px-3 py-2 text-[13px]">
                <span>
                  Tổng số lượng: <strong>{receipt.totalQuantity}</strong>
                </span>
                <span>
                  Tổng tiền: <strong>{money.format(receipt.totalCost)}</strong>
                </span>
              </div>
            }
          >
            {receipt.items.map((item) => (
              <tr key={item.sku}>
                <Td>
                  <div className="font-medium">{item.name}</div>
                  <div className="text-[12px] text-[#646970]">
                    <span className="font-mono">{item.sku}</span>
                    {item.variantLabel && ` · ${item.variantLabel}`}
                  </div>
                </Td>
                <Td className="text-right">{item.quantity}</Td>
                <Td className="text-right">{money.format(item.unitCost)}</Td>
                <Td className="text-right">{money.format(item.lineTotal)}</Td>
              </tr>
            ))}
          </AdminTable>
          <MetaBox title="Thông tin phiếu">
            <div className="text-[13px]">
              <Row label="Trạng thái">
                <AdminBadge
                  tone={receipt.status === "completed" ? "green" : receipt.status === "failed" ? "red" : "yellow"}
                >
                  {RECEIPT_STATUS_LABELS[receipt.status]}
                </AdminBadge>
              </Row>
              <Row label="Nhà cung cấp">{receipt.supplierName ?? "—"}</Row>
              <Row label="Ngày nhận hàng">{formatDate(receipt.receivedAt)}</Row>
              <Row label="Tạo lúc">{formatDateTime(receipt.createdAt)}</Row>
              <Row label="Người tạo">{receipt.createdByName ?? "—"}</Row>
              {receipt.note && (
                <p className="mt-2 border-t border-[#f0f0f1] pt-2 whitespace-pre-line">{receipt.note}</p>
              )}
            </div>
          </MetaBox>
        </div>
      )}
    </div>
  );
}
