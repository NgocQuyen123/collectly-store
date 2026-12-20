"use client";

import Link from "next/link";
import { useState } from "react";
import { REFUND_SOURCE_LABELS, REFUND_STATUS_LABELS } from "@/features/refunds/types";
import { formatDateTime, money } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { AdminBadge } from "../../components/admin-badge";
import { adminSecondaryButtonClassName } from "../../components/form-styles";
import { MetaBox } from "../../components/meta-box";
import { getOrderRefunds } from "../api";
import { InfoRow } from "./info-row";
import { OrderRefundModal } from "./order-refund-modal";

/** Hộp hoàn tiền trên trang chi tiết đơn (quyền "Giao dịch & hoàn tiền"): đã thu, đã hoàn, hoàn thêm. */
export function OrderRefundsBox({
  orderId,
  reloadKey,
  onNotice,
}: {
  orderId: string;
  reloadKey: string;
  onNotice: (text: string) => void;
}) {
  const summary = useApiQuery(`order-refunds:${orderId}:${reloadKey}`, () => getOrderRefunds(orderId));
  const [open, setOpen] = useState(false);
  const data = summary.data;

  return (
    <MetaBox
      title="Hoàn tiền"
      footer={
        data && data.refundable > 0 ? (
          <button type="button" className={adminSecondaryButtonClassName} onClick={() => setOpen(true)}>
            {data.items.length ? "Hoàn thêm tiền" : "Hoàn tiền / hoàn một phần"}
          </button>
        ) : undefined
      }
    >
      {summary.error && <p className="text-[#d63638]">{summary.error}</p>}
      {!data && !summary.error && <p className="text-[#646970]">Đang tải…</p>}
      {data && (
        <>
          <InfoRow label="Khách đã trả">{money.format(data.paid)}</InfoRow>
          <InfoRow label="Đã / đang hoàn">{money.format(data.refunded)}</InfoRow>
          <InfoRow label="Còn hoàn được">
            <strong>{money.format(data.refundable)}</strong>
          </InfoRow>
          {data.refundable > 0 && data.items.length > 0 && (
            <p className="mt-1 text-[12px] text-[#646970]">
              Các khoản bên dưới đã được tính. Nút “Hoàn thêm tiền” chỉ dùng khi cần hoàn thêm một khoản khác (ví dụ bồi
              thường), tối đa bằng số “Còn hoàn được”.
            </p>
          )}
          {data.items.length > 0 && (
            <ul className="mt-2 space-y-2 border-t border-[#f0f0f1] pt-2">
              {data.items.map((refund) => (
                <li key={refund._id}>
                  <div className="flex items-center justify-between gap-2">
                    <strong>{money.format(refund.amount)}</strong>
                    <AdminBadge tone={refund.status === "completed" ? "green" : "yellow"}>
                      {REFUND_STATUS_LABELS[refund.status]}
                    </AdminBadge>
                  </div>
                  <div className="text-[12px] text-[#646970]">
                    {REFUND_SOURCE_LABELS[refund.source] ?? refund.source} · {formatDateTime(refund.createdAt)}
                    {refund.createdBy ? ` · ${refund.createdBy}` : ""}
                  </div>
                  <div className="text-[12px] text-[#50575e]">{refund.reason}</div>
                </li>
              ))}
            </ul>
          )}
          {data.items.some((refund) => refund.status === "pending") && (
            <Link className="mt-2 inline-block text-[#2271b1] hover:underline" href="/admin/refunds">
              Xử lý ở Tài chính → Hoàn tiền ›
            </Link>
          )}
        </>
      )}
      {open && data && (
        <OrderRefundModal
          orderId={orderId}
          refundable={data.refundable}
          onClose={() => setOpen(false)}
          onDone={(message) => {
            setOpen(false);
            onNotice(message);
            summary.reload();
          }}
        />
      )}
    </MetaBox>
  );
}
