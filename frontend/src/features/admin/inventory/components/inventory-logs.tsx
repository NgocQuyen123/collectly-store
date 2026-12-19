"use client";

import { formatDateTime } from "@/lib/format";
import { AdminTable, Td } from "../../components/admin-table";
import { AdminToolbar } from "../../components/admin-toolbar";
import { adminFieldClassName } from "../../components/form-styles";
import { Pagination } from "../../components/pagination";
import { useAdminList } from "../../hooks/useAdminList";
import { getInventoryLogs } from "../api";
import { LOG_TYPE_TEXT, type InventoryLogType } from "../types";

/** Lịch sử nhập / xuất / điều chỉnh tồn kho. */
export function InventoryLogs({ reloadKey }: { reloadKey: number }) {
  const logs = useAdminList(`inventory-logs:${reloadKey}`, { sku: "", type: "" }, getInventoryLogs);
  const page = logs.data;
  return (
    <>
      <AdminToolbar
        search={logs.filters.sku}
        onSearch={(sku) => logs.setFilter({ sku })}
        placeholder="Lọc theo SKU chính xác"
        filters={
          <select
            className={`${adminFieldClassName} !w-auto`}
            value={logs.filters.type}
            onChange={(event) => logs.setFilter({ type: event.target.value })}
          >
            <option value="">Mọi loại</option>
            {(Object.keys(LOG_TYPE_TEXT) as InventoryLogType[]).map((type) => (
              <option key={type} value={type}>
                {LOG_TYPE_TEXT[type]}
              </option>
            ))}
          </select>
        }
      />
      <AdminTable
        loading={logs.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có lịch sử."
        columns={[
          { label: "Thời gian" },
          { label: "Sản phẩm / SKU" },
          { label: "Loại" },
          { label: "Thay đổi", className: "text-right" },
          { label: "Tồn sau", className: "text-right" },
          { label: "Ghi chú" },
          { label: "Người thực hiện" },
        ]}
        footer={
          <Pagination
            page={logs.page}
            pageSize={page?.limit ?? 30}
            total={page?.total ?? 0}
            unit="bản ghi"
            onPageChange={logs.setPage}
          />
        }
      >
        {page?.data.map((log) => (
          <tr key={log._id}>
            <Td className="whitespace-nowrap">{formatDateTime(log.createdAt)}</Td>
            <Td>
              {log.productName}
              <div className="text-[12px] text-[#646970]">{log.sku}</div>
            </Td>
            <Td>{LOG_TYPE_TEXT[log.type]}</Td>
            <Td className={`text-right font-semibold ${log.change > 0 ? "text-[#008a20]" : "text-[#d63638]"}`}>
              {log.change > 0 ? `+${log.change}` : log.change}
            </Td>
            <Td className="text-right">{log.stockAfter ?? "—"}</Td>
            <Td>
              {log.note ?? (log.orderCode ? `Đơn ${log.orderCode}` : "")}
              {log.reference && <div className="font-mono text-[12px] text-[#646970]">{log.reference}</div>}
            </Td>
            <Td>{log.actorName ?? "Hệ thống"}</Td>
          </tr>
        ))}
      </AdminTable>
    </>
  );
}
