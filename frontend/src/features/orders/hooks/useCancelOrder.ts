"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { cancelMyOrder } from "../api";
import type { CustomerOrderDetail, RefundAccount } from "../types";

const EMPTY_ACCOUNT: RefundAccount = { bankName: "", accountNumber: "", accountName: "" };

/** Huỷ đơn (UC16): chọn lý do; đơn đã chuyển khoản phải nhập tài khoản nhận hoàn tiền. */
export function useCancelOrder(order: CustomerOrderDetail, onDone: () => void) {
  const [reason, setReason] = useState("");
  const [otherReason, setOtherReason] = useState("");
  const [account, setAccount] = useState<RefundAccount>(EMPTY_ACCOUNT);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const needsRefund = order.paymentMethod === "bank" && (order.paymentStatus === "paid" || (order.receivedAmount ?? 0) > 0);

  const submit = async () => {
    const finalReason = reason === "Lý do khác" ? otherReason.trim() : reason;
    if (!finalReason) return setError("Vui lòng chọn hoặc nhập lý do huỷ đơn.");
    if (needsRefund && (!account.bankName.trim() || !account.accountNumber.trim() || !account.accountName.trim()))
      return setError("Vui lòng nhập đầy đủ tài khoản nhận tiền hoàn.");
    setSaving(true);
    setError("");
    try {
      await cancelMyOrder(order._id, finalReason, needsRefund ? account : undefined);
      onDone();
    } catch (cause) {
      setError(errorText(cause, "Không huỷ được đơn hàng."));
    } finally {
      setSaving(false);
    }
  };

  return {
    reason,
    setReason,
    otherReason,
    setOtherReason,
    account,
    setAccount: (patch: Partial<RefundAccount>) => setAccount((current) => ({ ...current, ...patch })),
    needsRefund,
    error,
    saving,
    submit,
  };
}
