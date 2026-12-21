"use client";

import Link from "next/link";
import { RETURN_STATUS_LABELS, RETURN_TYPE_LABELS, type ReturnRequest } from "@/features/returns/types";
import { formatDateTime, money } from "@/lib/format";
import { MetaBox } from "../../components/meta-box";
import { adminDangerButtonClassName, adminPrimaryButtonClassName } from "../../components/form-styles";
import { SlideOver } from "../../components/slide-over";
import { adminOrderPath } from "../../orders/api";

type Props = {
  request: ReturnRequest;
  busy: boolean;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
  onReceive: () => void;
};

/** Chi tiết yêu cầu trả hàng: sản phẩm, lý do, ảnh, tài khoản hoàn tiền, lịch sử + thao tác theo trạng thái. */
export function ReturnDetailDrawer({ request, busy, onClose, onApprove, onReject, onReceive }: Props) {
  return (
    <SlideOver
      title={`Yêu cầu ${RETURN_TYPE_LABELS[request.type].toLowerCase()}`}
      subtitle={
        <>
          Đơn{" "}
          <Link href={adminOrderPath(request.orderId)} className="text-[#2271b1] hover:underline">
            {request.orderCode}
          </Link>{" "}
          · {formatDateTime(request.createdAt)} · {RETURN_STATUS_LABELS[request.status]}
        </>
      }
      onClose={onClose}
    >
      <div className="space-y-4 p-6 text-[13px]">
        {(request.status === "pending" || request.status === "approved") && (
          <div className="flex flex-wrap gap-2">
            {request.status === "pending" && (
              <>
                <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={onApprove}>
                  Duyệt yêu cầu
                </button>
                <button type="button" className={adminDangerButtonClassName} disabled={busy} onClick={onReject}>
                  Từ chối
                </button>
              </>
            )}
            {request.status === "approved" && (
              <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={onReceive}>
                Đã nhận hàng trả
              </button>
            )}
            {request.status === "approved" && request.type === "refund" && (
              <>
                <Link className={adminPrimaryButtonClassName} href={`/admin/refunds?search=${encodeURIComponent(request.orderCode)}`}>
                  Xem khoản hoàn tiền
                </Link>
                <button type="button" className="text-[#2271b1] underline" disabled={busy} onClick={onApprove}>Đồng bộ sang tài chính</button>
              </>
            )}
          </div>
        )}
        <MetaBox title="Sản phẩm">
          <ul className="divide-y divide-[#f0f0f1]">
            {request.items.map((item) => (
              <li key={item.sku} className="flex justify-between gap-3 py-2">
                <span>
                  {item.name}
                  <span className="block font-mono text-[12px] text-[#646970]">{item.sku}</span>
                </span>
                <span className="whitespace-nowrap">
                  {item.quantity} × {money.format(item.price)}
                </span>
              </li>
            ))}
          </ul>
          {request.refundAmount !== undefined && (
            <p className="mt-2 text-right font-semibold">Số tiền hoàn: {money.format(request.refundAmount)}</p>
          )}
        </MetaBox>
        <MetaBox title="Lý do">
          <p className="font-medium">{request.reason}</p>
          {request.description && <p className="mt-1 whitespace-pre-line text-[#50575e]">{request.description}</p>}
          {request.video && (
            <a className="mt-2 inline-block text-[#2271b1] underline" href={request.video} target="_blank" rel="noreferrer">
              Mở video khách gửi
            </a>
          )}
          {request.images.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {request.images.map((url) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={url} alt="Ảnh khách gửi" className="h-20 w-20 border border-[#dcdcde] object-cover" />
                </a>
              ))}
            </div>
          )}
        </MetaBox>
        {request.refundAccount && (
          <MetaBox title="Tài khoản nhận hoàn tiền">
            <p>{request.refundAccount.bankName}</p>
            <p className="font-mono">{request.refundAccount.accountNumber}</p>
            <p>{request.refundAccount.accountName}</p>
          </MetaBox>
        )}
        <MetaBox title="Lịch sử xử lý">
          <ol className="space-y-2">
            {request.history.map((entry, index) => (
              <li key={index}>
                <span className="font-medium">{RETURN_STATUS_LABELS[entry.status as keyof typeof RETURN_STATUS_LABELS] ?? entry.status}</span>
                <span className="text-[#646970]"> · {formatDateTime(entry.at)}</span>
                {entry.note && <div className="text-[#50575e]">{entry.note}</div>}
              </li>
            ))}
          </ol>
          {request.rejectReason && <p className="mt-2 text-[#d63638]">Lý do từ chối: {request.rejectReason}</p>}
          {request.returnTrackingCode && <p className="mt-2">Mã vận đơn trả: {request.returnTrackingCode}</p>}
        </MetaBox>
      </div>
    </SlideOver>
  );
}
