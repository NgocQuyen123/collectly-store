"use client";

import Link from "next/link";
import { formatDate, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminFieldClassName, adminPrimaryButtonClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { useAdminList } from "../hooks/useAdminList";
import { getStockReceipts, getSuppliers } from "./api";
import { RECEIPT_STATUS_LABELS, receiptPath, type ReceiptFilters } from "./types";

const INITIAL: ReceiptFilters = { search: "", supplierId: "", from: "", to: "" };

/** Danh sách phiếu nhập kho, lọc theo nhà cung cấp / khoảng ngày, tổng tiền nhập. */
export function AdminStockReceipts() {
  const list = useAdminList("stock-receipts", INITIAL, getStockReceipts);
  const suppliers = useApiQuery("receipt-supplier-filter", () => getSuppliers({ all: true }));
  const page = list.data;

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Nhập hàng"
        description="Mỗi phiếu nhập cộng tồn kho và tính lại giá vốn bình quân, dùng để tính lợi nhuận gộp."
        actions={
          <Link href="/admin/stock-receipts/new" className={adminPrimaryButtonClassName}>
            Tạo phiếu nhập
          </Link>
        }
      />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Mã phiếu, nhà cung cấp, SKU"
        filters={
          <>
            <select
              className={`${adminFieldClassName} w-auto!`}
              value={list.filters.supplierId}
              onChange={(event) => list.setFilter({ supplierId: event.target.value })}
            >
              <option value="">Mọi nhà cung cấp</option>
              {(suppliers.data ?? []).map((supplier) => (
                <option key={supplier._id} value={supplier._id}>
                  {supplier.name}
                  {supplier.isActive ? "" : " (ngừng)"}
                </option>
              ))}
            </select>
            <input
              className={`${adminFieldClassName} w-auto!`}
              type="date"
              aria-label="Từ ngày"
              value={list.filters.from}
              onChange={(event) => list.setFilter({ from: event.target.value })}
            />
            <span className="text-[#646970]">→</span>
            <input
              className={`${adminFieldClassName} w-auto!`}
              type="date"
              aria-label="Đến ngày"
              value={list.filters.to}
              onChange={(event) => list.setFilter({ to: event.target.value })}
            />
          </>
        }
      />
      {page && (
        <p className="mb-2 text-[13px] text-[#50575e]">
          Đã nhập theo bộ lọc: <strong>{page.totalQuantity}</strong> sản phẩm ·{" "}
          <strong>{money.format(page.totalCost)}</strong>
        </p>
      )}
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có phiếu nhập."
        columns={[
          { label: "Mã phiếu" },
          { label: "Ngày nhận" },
          { label: "Nhà cung cấp" },
          { label: "Số dòng", className: "text-right" },
          { label: "Số lượng", className: "text-right" },
          { label: "Tổng tiền", className: "text-right" },
          { label: "Trạng thái" },
          { label: "Người tạo" },
        ]}
        footer={
          <Pagination
            page={list.page}
            pageSize={page?.limit ?? 20}
            total={page?.total ?? 0}
            unit="phiếu"
            onPageChange={list.setPage}
          />
        }
      >
        {page?.data.map((receipt) => (
          <tr key={receipt._id}>
            <Td>
              <Link href={receiptPath(receipt._id)} className="font-mono font-semibold text-[#2271b1] hover:underline">
                {receipt.code}
              </Link>
            </Td>
            <Td>{formatDate(receipt.receivedAt)}</Td>
            <Td>{receipt.supplierName ?? <span className="text-[#646970]">—</span>}</Td>
            <Td className="text-right">{receipt.items.length}</Td>
            <Td className="text-right">{receipt.totalQuantity}</Td>
            <Td className="text-right">{money.format(receipt.totalCost)}</Td>
            <Td>
              <AdminBadge
                tone={receipt.status === "completed" ? "green" : receipt.status === "failed" ? "red" : "yellow"}
              >
                {RECEIPT_STATUS_LABELS[receipt.status]}
              </AdminBadge>
            </Td>
            <Td>{receipt.createdByName ?? "—"}</Td>
          </tr>
        ))}
      </AdminTable>
    </div>
  );
}
