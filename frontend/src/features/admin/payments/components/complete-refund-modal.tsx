"use client";

import { useState } from "react";
import type { Refund } from "@/features/refunds/types";
import { money } from "@/lib/format";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminTextareaClassName,
} from "../../components/form-styles";
import { RefundQrBox } from "./refund-qr-box";

type Props = {
  refund: Refund;
  busy: boolean;
  onClose: () => void;
  onConfirm: (input: { transactionRef: string; note?: string }) => void;
};

/** Xác nhận đã chuyển khoản hoàn tiền: quét QR điền sẵn để chuyển, rồi nhập mã giao dịch ngân hàng làm bằng chứng. */
export function CompleteRefundModal({ refund, busy, onClose, onConfirm }: Props) {
  const [transactionRef, setTransactionRef] = useState("");
  const [note, setNote] = useState("");
  const account = refund.bankAccount;
  return (
    <AdminModal
      title="Xác nhận đã hoàn tiền"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={busy || !transactionRef.trim()}
            onClick={() => onConfirm({ transactionRef: transactionRef.trim(), note: note.trim() || undefined })}
          >
            {busy ? "Đang lưu…" : "Đã chuyển tiền"}
          </button>
        </>
      }
    >
      <dl className="grid grid-cols-[140px_1fr] gap-y-1 rounded-[2px] border border-[#dcdcde] bg-[#f6f7f7] p-3">
        <dt className="text-[#646970]">Đơn hàng</dt>
        <dd className="font-semibold">{refund.orderCode ?? "—"}</dd>
        <dt className="text-[#646970]">Số tiền</dt>
        <dd className="font-semibold text-[#d63638]">{money.format(refund.amount)}</dd>
        <dt className="text-[#646970]">Ngân hàng</dt>
        <dd>{account?.bankName ?? "Chưa có"}</dd>
        <dt className="text-[#646970]">Số tài khoản</dt>
        <dd className="font-mono">{account?.accountNumber ?? "—"}</dd>
        <dt className="text-[#646970]">Chủ tài khoản</dt>
        <dd>{account?.accountName ?? "—"}</dd>
      </dl>
      {refund.qrUrl && (
        <RefundQrBox
          qrUrl={refund.qrUrl}
          content={refund.transferContent ?? `${refund.orderCode ?? ""} HOAN`.trim()}
          bankName={account?.bankName}
        />
      )}
      {!account?.accountNumber && (
        <p className="text-[#996800]">Khách chưa cung cấp tài khoản nhận tiền — liên hệ khách trước khi chuyển.</p>
      )}
      <AdminField label="Mã giao dịch ngân hàng *">
        <input
          className={adminFieldClassName}
          value={transactionRef}
          maxLength={100}
          placeholder="Nhập sau khi chuyển xong"
          onChange={(event) => setTransactionRef(event.target.value)}
        />
        <p className="mt-1 text-[12px] text-[#646970]">
          Chưa chuyển thì chưa có mã. Quét QR và chuyển tiền trước, rồi lấy “Mã giao dịch / Số tham chiếu” trong màn
          hình kết quả hoặc lịch sử giao dịch của app ngân hàng và dán vào đây.
        </p>
      </AdminField>
      <AdminField label="Ghi chú">
        <textarea
          className={adminTextareaClassName}
          value={note}
          maxLength={300}
          onChange={(event) => setNote(event.target.value)}
        />
      </AdminField>
    </AdminModal>
  );
}
