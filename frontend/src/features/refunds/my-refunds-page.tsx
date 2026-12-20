"use client";

import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { formatDateTime, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { useRealtime } from "@/lib/realtime";
import { downloadRefundReceipt } from "@/lib/refund-receipt";
import { getMyRefunds } from "./api";
import { REFUND_SOURCE_LABELS, REFUND_STATUS_LABELS } from "./types";

/** Các khoản hoàn tiền của tôi (huỷ đơn đã thanh toán, trả hàng, chuyển thừa…). */
export function MyRefundsPage() {
  const { data, error, reload } = useApiQuery("my-refunds", getMyRefunds);
  useRealtime("notification", (event) => {
    if ((event as { type?: string } | null)?.type === "refund") reload();
  });
  return (
    <div className="stack">
      <h1>Hoàn tiền</h1>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {!data && !error && <LoadingMessage />}
      {data?.length === 0 && (
        <EmptyState icon="💳" title="Chưa có khoản hoàn tiền" description="Các khoản hoàn tiền của bạn sẽ hiển thị ở đây." />
      )}
      {data?.map((refund) => (
        <article key={refund._id} className="order-card">
          <div className="row-between">
            <strong>{money.format(refund.amount)}</strong>
            <span className={`badge ${refund.status === "completed" ? "badge-green" : "badge-orange"}`}>
              {REFUND_STATUS_LABELS[refund.status]}
            </span>
          </div>
          <div className="small muted">
            {REFUND_SOURCE_LABELS[refund.source]}
            {refund.orderCode ? ` · Đơn ${refund.orderCode}` : ""} · {formatDateTime(refund.createdAt)}
          </div>
          {refund.bankAccount?.accountNumber && (
            <div className="small">
              Về tài khoản {refund.bankAccount.bankName} · {refund.bankAccount.accountNumber}
            </div>
          )}
          {refund.status === "completed" && (
            <div className="small text-success">
              Đã chuyển lúc {formatDateTime(refund.processedAt)}
              {refund.transactionRef ? ` · Mã giao dịch ${refund.transactionRef}` : ""}
            </div>
          )}
          {refund.status === "completed" && (
            <button className="button button-outline" type="button" onClick={() => downloadRefundReceipt(refund)}>
              Tải chứng từ hoàn tiền
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
