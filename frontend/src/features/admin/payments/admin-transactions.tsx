"use client";

import { useState } from "react";
import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminFieldClassName, adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { PromptModal } from "../components/prompt-modal";
import { StatusTabs } from "../components/status-tabs";
import { useAdminAction } from "../hooks/useAdminAction";
import { useAdminList } from "../hooks/useAdminList";
import { assignTransaction, getTransactions } from "./api";
import { MATCH_TEXT, MATCH_TONE, type MatchStatus, type Transaction } from "./types";

/** Giao dịch SePay & đối soát (UC30): lọc theo kết quả khớp, gán giao dịch lạc vào đơn. */
export function AdminTransactions() {
  const list = useAdminList("transactions", { matchStatus: "", search: "", from: "", to: "" }, getTransactions);
  const action = useAdminAction();
  const [assigning, setAssigning] = useState<Transaction | null>(null);
  const page = list.data;
  const counts = page?.counts ?? {};

  return (
    <div className="w-full">
      <AdminPageHeader title="Giao dịch SePay" description="Đối soát tiền chuyển khoản với đơn hàng. Giao dịch không khớp có thể gán thủ công vào đơn." />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "", label: "Tất cả" },
          ...(Object.keys(MATCH_TEXT) as MatchStatus[]).map((status) => ({
            value: status,
            label: `${MATCH_TEXT[status]}${counts[status] ? ` · ${money.format(counts[status].amount)}` : ""}`,
            count: counts[status]?.count ?? 0,
          })),
        ]}
        value={list.filters.matchStatus}
        onChange={(matchStatus) => list.setFilter({ matchStatus })}
      />
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Mã GD, mã đơn, nội dung…"
        filters={
          <>
            <input className={`${adminFieldClassName} !w-auto`} type="date" aria-label="Từ ngày" value={list.filters.from} onChange={(event) => list.setFilter({ from: event.target.value })} />
            <input className={`${adminFieldClassName} !w-auto`} type="date" aria-label="Đến ngày" value={list.filters.to} onChange={(event) => list.setFilter({ to: event.target.value })} />
          </>
        }
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Chưa có giao dịch."
        minWidth={960}
        columns={[{ label: "Thời gian" }, { label: "Mã giao dịch" }, { label: "Số tiền", className: "text-right" }, { label: "Nội dung" }, { label: "Mã đơn" }, { label: "Kết quả" }, { label: "Ghi chú" }]}
        footer={<Pagination page={list.page} pageSize={page?.limit ?? 20} total={page?.total ?? 0} unit="giao dịch" onPageChange={list.setPage} />}
      >
        {page?.data.map((item) => (
          <tr key={item._id}>
            <Td className="whitespace-nowrap">{formatDateTime(item.transactionAt ?? item.createdAt)}</Td>
            <Td className="font-mono text-[12px]">{item.transactionId}</Td>
            <Td className="text-right font-semibold">{item.amount !== undefined ? money.format(item.amount) : "—"}</Td>
            <Td className="max-w-[260px] break-words text-[12px]">{item.content}</Td>
            <Td>{item.code ?? "—"}</Td>
            <Td>
              {item.matchStatus ? <AdminBadge tone={MATCH_TONE[item.matchStatus]}>{MATCH_TEXT[item.matchStatus]}</AdminBadge> : <AdminBadge>{item.status}</AdminBadge>}
              {item.matchStatus === "unmatched" && (
                <div>
                  <button type="button" className={adminRowActionClassName} onClick={() => setAssigning(item)}>
                    Gán vào đơn
                  </button>
                </div>
              )}
            </Td>
            <Td className="text-[12px] text-[#50575e]">
              {item.note ?? item.error}
              {item.assignedBy && <div>Gán bởi {item.assignedBy}</div>}
            </Td>
          </tr>
        ))}
      </AdminTable>
      {assigning && (
        <PromptModal
          title="Gán giao dịch vào đơn hàng"
          message={`Giao dịch ${assigning.transactionId} — ${money.format(assigning.amount ?? 0)}. Nhập mã đơn để cộng tiền vào đơn đó (thiếu/thừa sẽ được xử lý như chuyển khoản thường).`}
          placeholder="Mã đơn, VD: CLT250101ABCD"
          required
          busy={action.busy}
          confirmLabel="Gán"
          onClose={() => setAssigning(null)}
          onConfirm={(code) =>
            void action.run(() => assignTransaction(assigning._id, code.trim().toUpperCase()), "Đã gán giao dịch vào đơn.").then((result) => {
              if (result !== undefined) {
                setAssigning(null);
                list.reload();
              }
            })
          }
        />
      )}
    </div>
  );
}
