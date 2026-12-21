"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { BANK_NAMES } from "@/lib/bank-names";
import { money } from "@/lib/format";
import { AdminAlert } from "../../components/admin-alert";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { createOrderRefund } from "../api";

const REASONS = [
  "Bồi thường hàng lỗi / thiếu phụ kiện",
  "Giảm giá sau bán",
  "Hoàn phí vận chuyển",
  "Khách trả lại một phần hàng",
];

/** Tạo khoản hoàn tiền tay / hoàn một phần cho đơn; không vượt số còn được hoàn. */
export function OrderRefundModal({
  orderId,
  refundable,
  onClose,
  onDone,
}: {
  orderId: string;
  refundable: number;
  onClose: () => void;
  onDone: (message: string) => void;
}) {
  const [amount, setAmount] = useState(String(refundable));
  const [reason, setReason] = useState("");
  const [bank, setBank] = useState({ bankName: "", accountNumber: "", accountName: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const value = Number(amount);
  const bankFilled = Object.values(bank).filter((field) => field.trim()).length;

  const submit = async () => {
    if (!Number.isSafeInteger(value) || value < 1000) return setError("Số tiền hoàn phải là số nguyên từ 1.000đ.");
    if (value > refundable) return setError(`Chỉ còn hoàn được ${money.format(refundable)}.`);
    if (!reason.trim()) return setError("Vui lòng nhập lý do hoàn tiền.");
    if (bankFilled > 0 && bankFilled < 3)
      return setError("Nhập đủ ngân hàng, số tài khoản và chủ tài khoản (hoặc bỏ trống cả 3).");
    setSaving(true);
    setError("");
    try {
      await createOrderRefund(orderId, {
        amount: value,
        reason: reason.trim(),
        ...(bankFilled === 3
          ? {
              bankAccount: {
                bankName: bank.bankName.trim(),
                accountNumber: bank.accountNumber.trim(),
                accountName: bank.accountName.trim(),
              },
            }
          : {}),
      });
      onDone(`Đã tạo yêu cầu hoàn ${money.format(value)}. Xác nhận sau khi chuyển khoản ở Tài chính → Hoàn tiền.`);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminModal
      title="Hoàn tiền cho đơn"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Huỷ
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={saving} onClick={() => void submit()}>
            {saving ? "Đang tạo…" : "Tạo yêu cầu hoàn"}
          </button>
        </>
      }
    >
      <p className="text-[#50575e]">
        Còn hoàn được tối đa <strong>{money.format(refundable)}</strong>. Hệ thống chỉ ghi nhận yêu cầu; kế toán chuyển
        khoản rồi bấm &quot;Xác nhận đã hoàn&quot;.
      </p>
      <AdminField label="Số tiền hoàn (VND)">
        <input
          className={adminFieldClassName}
          type="number"
          min={1000}
          max={refundable}
          step={1000}
          value={amount}
          onChange={(event) => setAmount(event.target.value)}
        />
      </AdminField>
      <AdminField label="Lý do">
        <input
          className={adminFieldClassName}
          list="order-refund-reasons"
          maxLength={300}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        <datalist id="order-refund-reasons">
          {REASONS.map((item) => (
            <option key={item} value={item} />
          ))}
        </datalist>
      </AdminField>
      <p className="text-[12px] font-semibold text-[#1d2327]">Tài khoản nhận tiền của khách (không bắt buộc)</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <AdminField label="Ngân hàng">
          <input
            className={adminFieldClassName}
            maxLength={120}
            list="order-refund-bank-names"
            value={bank.bankName}
            onChange={(event) => setBank((current) => ({ ...current, bankName: event.target.value }))}
          />
          <datalist id="order-refund-bank-names">
            {BANK_NAMES.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </AdminField>
        <AdminField label="Số tài khoản">
          <input
            className={adminFieldClassName}
            maxLength={40}
            value={bank.accountNumber}
            onChange={(event) => setBank((current) => ({ ...current, accountNumber: event.target.value }))}
          />
        </AdminField>
        <AdminField label="Chủ tài khoản">
          <input
            className={adminFieldClassName}
            maxLength={120}
            value={bank.accountName}
            onChange={(event) => setBank((current) => ({ ...current, accountName: event.target.value }))}
          />
        </AdminField>
      </div>
      {error && <AdminAlert>{error}</AdminAlert>}
    </AdminModal>
  );
}
