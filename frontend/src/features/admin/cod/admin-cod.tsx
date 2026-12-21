"use client";

import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { StatusTabs } from "../components/status-tabs";
import { CodImportForm } from "./components/cod-import-form";
import { useAdminCod } from "./hooks/useAdminCod";
import type { CodState } from "./types";

const STATE_TEXT: Record<CodState, string> = { pending: "Chưa nhận tiền", matched: "Khớp", mismatch: "Lệch tiền" };

/** Đối soát tiền thu hộ (COD) với ViettelPost. */
export function AdminCod() {
  const { list, action, result, record, undo, dialog } = useAdminCod();
  const page = list.data;

  return (
    <div className="w-full">
      {dialog}
      <AdminPageHeader
        title="Đối soát COD"
        description="So tiền ViettelPost chuyển về với tiền phải thu của các đơn COD đã giao. Nếu bảng kê đã trừ cước, đơn sẽ hiện là lệch tiền."
      />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <CodImportForm busy={action.busy} onSubmit={record} />
      {result && (
        <AdminAlert tone={result.failed.length || result.mismatched ? "warning" : "success"}>
          Khớp {result.matched} đơn, lệch tiền {result.mismatched} đơn, không ghi nhận {result.failed.length} dòng.
          {result.failed.map((row, index) => (
            <div key={index}>
              {row.key}: {row.reason}
            </div>
          ))}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "", label: "Tất cả" },
          ...(Object.keys(STATE_TEXT) as CodState[]).map((state) => ({
            value: state,
            label: `${STATE_TEXT[state]} · ${money.format(page?.summary[state]?.expected ?? 0)}`,
            count: page?.summary[state]?.count ?? 0,
          })),
        ]}
        value={list.filters.state}
        onChange={(state) => list.setFilter({ state })}
      />
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Mã đơn, mã vận đơn…"
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có đơn COD đã giao."
        minWidth={900}
        columns={[
          { label: "Đơn hàng" },
          { label: "Mã vận đơn" },
          { label: "Ngày giao" },
          { label: "Phải thu", className: "text-right" },
          { label: "Đã nhận", className: "text-right" },
          { label: "Kết quả" },
        ]}
        footer={
          <Pagination
            page={list.page}
            pageSize={page?.limit ?? 20}
            total={page?.total ?? 0}
            unit="đơn"
            onPageChange={list.setPage}
          />
        }
      >
        {page?.data.map((order) => {
          const paid = order.codRemittance;
          const diff = paid ? paid.amount - order.totalPrice : 0;
          return (
            <tr key={order._id}>
              <Td>
                <div className="font-semibold">{order.code}</div>
                <div className="text-[12px] text-[#646970]">{order.shippingAddress?.receiver}</div>
              </Td>
              <Td className="font-mono text-[12px]">{order.shipment?.trackingCode ?? "—"}</Td>
              <Td className="whitespace-nowrap">{order.deliveredAt ? formatDateTime(order.deliveredAt) : "—"}</Td>
              <Td className="text-right">{money.format(order.totalPrice)}</Td>
              <Td className="text-right">
                {paid ? money.format(paid.amount) : "—"}
                {paid && (
                  <div className="text-[12px] text-[#646970]">
                    {formatDateTime(paid.remittedAt)}
                    {paid.reference ? ` · ${paid.reference}` : ""}
                  </div>
                )}
              </Td>
              <Td>
                {!paid && <AdminBadge tone="yellow">{STATE_TEXT.pending}</AdminBadge>}
                {paid && diff === 0 && <AdminBadge tone="green">{STATE_TEXT.matched}</AdminBadge>}
                {paid && diff !== 0 && (
                  <AdminBadge tone="red">
                    {diff > 0 ? "Thừa" : "Thiếu"} {money.format(Math.abs(diff))}
                  </AdminBadge>
                )}
                {paid && (
                  <div>
                    <button type="button" className={adminRowActionClassName} onClick={() => void undo(order._id)}>
                      Xóa ghi nhận
                    </button>
                  </div>
                )}
              </Td>
            </tr>
          );
        })}
      </AdminTable>
    </div>
  );
}
