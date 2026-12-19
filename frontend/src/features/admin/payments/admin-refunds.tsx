"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { REFUND_SOURCE_LABELS, REFUND_STATUS_LABELS, type Refund } from "@/features/refunds/types";
import { formatDateTime, money } from "@/lib/format";
import { AdminAlert } from "../components/admin-alert";
import { AdminBadge } from "../components/admin-badge";
import { AdminPageHeader } from "../components/admin-page-header";
import { AdminTable, Td } from "../components/admin-table";
import { AdminToolbar } from "../components/admin-toolbar";
import { adminRowActionClassName } from "../components/form-styles";
import { Pagination } from "../components/pagination";
import { StatusTabs } from "../components/status-tabs";
import { useAdminAction } from "../hooks/useAdminAction";
import { useAdminList } from "../hooks/useAdminList";
import { completeRefund, getRefunds } from "./api";
import { CompleteRefundModal } from "./components/complete-refund-modal";
import { adminOrderPath } from "../orders/api";
import { downloadRefundReceipt } from "@/lib/refund-receipt";

/** Hoàn tiền (UC31): danh sách khoản cần hoàn, xác nhận đã chuyển khoản. */
export function AdminRefunds() {
  const search = useSearchParams().get("search") ?? "";
  const list = useAdminList("refunds", { status: search ? "" : "pending", search }, getRefunds);
  const action = useAdminAction();
  const [completing, setCompleting] = useState<Refund | null>(null);
  const page = list.data;

  return (
    <div className="w-full">
      <AdminPageHeader
        title="Hoàn tiền"
        description={
          page ? `Tổng tiền đang chờ hoàn: ${money.format(page.pendingAmount)}` : "Các khoản tiền cần trả lại khách."
        }
      />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {action.notice && (
        <AdminAlert tone={action.notice.tone} onDismiss={action.clear}>
          {action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs
        tabs={[
          { value: "pending", label: REFUND_STATUS_LABELS.pending },
          { value: "completed", label: REFUND_STATUS_LABELS.completed },
          { value: "", label: "Tất cả" },
        ]}
        value={list.filters.status}
        onChange={(status) => list.setFilter({ status })}
      />
      <AdminToolbar
        search={list.filters.search}
        onSearch={(search) => list.setFilter({ search })}
        placeholder="Mã đơn, số tài khoản…"
      />
      <AdminTable
        loading={list.loading}
        rowCount={page?.data.length ?? 0}
        empty="Không có khoản hoàn tiền nào."
        minWidth={960}
        columns={[
          { label: "Đơn hàng" },
          { label: "Lý do" },
          { label: "Số tiền", className: "text-right" },
          { label: "Tài khoản nhận" },
          { label: "Trạng thái" },
          { label: "Ngày tạo" },
        ]}
        footer={
          <Pagination
            page={list.page}
            pageSize={page?.limit ?? 20}
            total={page?.total ?? 0}
            unit="khoản"
            onPageChange={list.setPage}
          />
        }
      >
        {page?.data.map((refund) => (
          <tr key={refund._id}>
            <Td>
              {refund.orderId ? (
                <Link href={adminOrderPath(refund.orderId)} className="font-semibold text-[#2271b1] hover:underline">
                  {refund.orderCode ?? refund.orderId}
                </Link>
              ) : (
                (refund.orderCode ?? "—")
              )}
              {refund.status === "pending" && (
                <div>
                  <button type="button" className={adminRowActionClassName} onClick={() => setCompleting(refund)}>
                    Xác nhận đã hoàn
                  </button>
                </div>
              )}
              {refund.status === "completed" && (
                <button type="button" className={adminRowActionClassName} onClick={() => downloadRefundReceipt(refund)}>
                  Tải chứng từ hoàn tiền
                </button>
              )}
            </Td>
            <Td>
              <div className="font-medium">{REFUND_SOURCE_LABELS[refund.source] ?? refund.source}</div>
              <div className="text-[12px] text-[#646970]">{refund.reason}</div>
              {refund.createdBy && <div className="text-[12px] text-[#646970]">Tạo bởi {refund.createdBy}</div>}
            </Td>
            <Td className="text-right font-semibold">{money.format(refund.amount)}</Td>
            <Td className="text-[12px]">
              {refund.bankAccount?.accountNumber ? (
                <>
                  <div>{refund.bankAccount.bankName}</div>
                  <div className="font-mono">{refund.bankAccount.accountNumber}</div>
                  <div>{refund.bankAccount.accountName}</div>
                </>
              ) : (
                <span className="text-[#996800]">Chưa cung cấp</span>
              )}
            </Td>
            <Td>
              <AdminBadge tone={refund.status === "completed" ? "green" : "yellow"}>
                {REFUND_STATUS_LABELS[refund.status]}
              </AdminBadge>
              {refund.transactionRef && <div className="mt-1 font-mono text-[12px]">{refund.transactionRef}</div>}
              {refund.note && <div className="text-[12px] text-[#646970]">{refund.note}</div>}
            </Td>
            <Td className="whitespace-nowrap">
              {formatDateTime(refund.createdAt)}
              {refund.processedAt && (
                <div className="text-[12px] text-[#646970]">Hoàn: {formatDateTime(refund.processedAt)}</div>
              )}
            </Td>
          </tr>
        ))}
      </AdminTable>
      {completing && (
        <CompleteRefundModal
          refund={completing}
          busy={action.busy}
          onClose={() => setCompleting(null)}
          onConfirm={(input) =>
            void action
              .run(() => completeRefund(completing._id, input), "Đã ghi nhận hoàn tiền.")
              .then((result) => {
                if (result !== undefined) {
                  setCompleting(null);
                  list.reload();
                }
              })
          }
        />
      )}
    </div>
  );
}
