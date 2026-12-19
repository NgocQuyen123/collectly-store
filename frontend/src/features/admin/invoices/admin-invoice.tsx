"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { InvoiceSheet, type InvoiceView } from "@/components/invoice-sheet";
import { formatDateTime } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminAlert } from "../components/admin-alert";
import { PromptModal } from "../components/prompt-modal";
import { getInvoice, getOrderInvoice } from "./api";
import { useInvoiceActions } from "./hooks/useInvoiceActions";

/** Một hóa đơn: `?id=<mã đơn>` (hiện hành hoặc nháp) hay `?invoice=<mã hóa đơn>` (kể cả đã huỷ). */
export function AdminInvoice() {
  const params = useSearchParams();
  const orderId = params.get("id") ?? "";
  const invoiceId = params.get("invoice") ?? "";
  const query = useApiQuery(orderId || invoiceId ? `invoice:${orderId}:${invoiceId}` : null, async () =>
    invoiceId ? { invoice: await getInvoice(invoiceId), draft: null } : getOrderInvoice(orderId),
  );
  const actions = useInvoiceActions(query.reload);
  const [cancelling, setCancelling] = useState(false);
  const record = query.data?.invoice;
  const view: InvoiceView | null = record ?? (query.data?.draft ? { content: query.data.draft } : null);
  const { busy, notice } = actions.action;

  return (
    <div className="mx-auto max-w-[900px] text-[13px]">
      <div className="mb-3 flex flex-wrap gap-4">
        <Link className="text-[#2271b1] hover:underline" href="/admin/orders/invoices">
          ‹ Danh sách hóa đơn
        </Link>
        <Link className="text-[#2271b1] hover:underline" href="/admin/seller">
          Sửa thông tin người bán
        </Link>
      </div>
      {query.error && <AdminAlert>{query.error}</AdminAlert>}
      {notice && (
        <AdminAlert tone={notice.tone} onDismiss={actions.action.clear}>
          {notice.text}
        </AdminAlert>
      )}
      {!orderId && !invoiceId && <AdminAlert>Thiếu mã đơn hàng.</AdminAlert>}
      {record?.sentAt && (
        <AdminAlert tone="info">
          Đã gửi tới {record.sentTo} lúc {formatDateTime(record.sentAt)} ({record.sendCount} lần).
        </AdminAlert>
      )}
      {query.data && !view && (
        <AdminAlert tone="warning">Đơn chưa thanh toán hoặc đã huỷ nên chưa xuất được hóa đơn.</AdminAlert>
      )}
      {view && (
        <InvoiceSheet
          invoice={view}
          actions={
            !record ? (
              <button
                type="button"
                className="button button-primary"
                disabled={busy}
                onClick={() => void actions.issue(orderId)}
              >
                Phát hành hóa đơn
              </button>
            ) : (
              record.status === "issued" && (
                <>
                  <button
                    type="button"
                    className="button button-outline"
                    disabled={busy}
                    onClick={() => setCancelling(true)}
                  >
                    Huỷ hóa đơn
                  </button>
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={busy}
                    onClick={() => void actions.send(record._id)}
                  >
                    {busy ? "Đang xử lý…" : record.sentAt ? "Gửi lại email" : "Gửi email cho khách"}
                  </button>
                </>
              )
            )
          }
        />
      )}
      {cancelling && record && (
        <PromptModal
          title="Huỷ hóa đơn"
          message="Hóa đơn vẫn được lưu và đánh dấu đã huỷ. Sau đó có thể phát hành hóa đơn mới với số tiếp theo."
          required
          danger
          busy={busy}
          confirmLabel="Huỷ hóa đơn"
          onClose={() => setCancelling(false)}
          onConfirm={(reason) =>
            void actions.cancel(record._id, reason).then((ok) => {
              if (ok) setCancelling(false);
            })
          }
        />
      )}
    </div>
  );
}
