"use client";

import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { formatDateTime, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { useRealtime } from "@/lib/realtime";
import { getMyReturns } from "./api";
import { useCancelReturn } from "./hooks/useCancelReturn";
import { RETURN_STATUS_BADGE, RETURN_STATUS_LABELS, RETURN_TYPE_LABELS } from "./types";

/** Danh sách yêu cầu đổi/trả của tôi (UC19). */
export function MyReturnsPage() {
  const { data, error, reload } = useApiQuery("my-returns", getMyReturns);
  useRealtime("notification", reload);
  const withdraw = useCancelReturn(reload);
  return (
    <div className="stack">
      {withdraw.dialog}
      <h1>Đổi / trả hàng</h1>
      <p className="muted small">
        Bạn có thể yêu cầu đổi/trả trong 7 ngày kể từ khi nhận hàng, tại trang chi tiết của{" "}
        <Link className="text-link" href="/tai-khoan/don-hang?status=delivered">
          đơn đã giao
        </Link>
        .
      </p>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {withdraw.error && <ErrorMessage>{withdraw.error}</ErrorMessage>}
      {!data && !error && <LoadingMessage />}
      {data?.length === 0 && (
        <EmptyState icon="↩" title="Chưa có yêu cầu đổi/trả" description="Các yêu cầu của bạn sẽ hiển thị ở đây." />
      )}
      {data?.map((request) => (
        <article key={request._id} className="order-card">
          <div className="row-between">
            <strong>
              {RETURN_TYPE_LABELS[request.type]} · Đơn {request.orderCode}
            </strong>
            <span className={`badge ${RETURN_STATUS_BADGE[request.status]}`}>
              {RETURN_STATUS_LABELS[request.status]}
            </span>
          </div>
          <div className="small muted">
            {formatDateTime(request.createdAt)} · {request.reason}
          </div>
          <div className="small">{request.items.map((item) => `${item.name} × ${item.quantity}`).join(", ")}</div>
          {request.refundAmount ? (
            <div className="small">Số tiền hoàn: {money.format(request.refundAmount)}</div>
          ) : null}
          {request.status === "approved" && (
            <div className="small text-success">
              Yêu cầu đã được duyệt. Vui lòng đóng gói và gửi hàng về cửa hàng
              {request.adminNote ? `: ${request.adminNote}` : "."}
            </div>
          )}
          {request.rejectReason && <div className="small text-danger">Lý do từ chối: {request.rejectReason}</div>}
          {request.status === "pending" && (
            <div>
              <button
                type="button"
                className="button button-outline button-small"
                disabled={withdraw.busyId === request._id}
                onClick={() => void withdraw.cancel(request._id)}
              >
                {withdraw.busyId === request._id ? "Đang hủy…" : "Hủy yêu cầu"}
              </button>
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
