"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getMyOrder } from "@/features/orders/api";
import type { RefundAccount } from "@/features/orders/types";
import { errorText } from "@/lib/api";
import { useApiQuery } from "@/lib/use-api-query";
import { createReturn } from "../api";
import type { ReturnType } from "../types";

const EMPTY_ACCOUNT: RefundAccount = { bankName: "", accountNumber: "", accountName: "" };

/** Gửi yêu cầu đổi/trả (UC19): chọn sản phẩm + số lượng, lý do, ảnh, tài khoản nhận hoàn tiền. */
export function useReturnForm(orderId: string) {
  const router = useRouter();
  const order = useApiQuery(orderId ? `return-order:${orderId}` : null, () => getMyOrder(orderId));
  const [type, setType] = useState<ReturnType>("refund");
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [account, setAccount] = useState<RefundAccount>(EMPTY_ACCOUNT);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const items = (order.data?.items ?? [])
      .map((item) => ({ productId: item.productId, sku: item.sku, quantity: quantities[item.sku] ?? 0 }))
      .filter((item) => item.quantity > 0);
    if (!items.length) return setError("Vui lòng chọn sản phẩm cần đổi/trả.");
    if (!reason) return setError("Vui lòng chọn lý do.");
    if (reason === "Lý do khác" && !description.trim()) return setError("Vui lòng mô tả lý do.");
    if (!images.length) return setError("Vui lòng đính kèm ít nhất 1 ảnh tình trạng sản phẩm.");
    const needsAccount = type === "refund" && order.data?.paymentMethod === "bank";
    if (needsAccount && (!account.bankName.trim() || !account.accountNumber.trim() || !account.accountName.trim()))
      return setError("Vui lòng nhập tài khoản nhận tiền hoàn.");
    setSaving(true);
    setError("");
    try {
      await createReturn({
        orderId,
        type,
        items,
        reason,
        description: description.trim() || undefined,
        images,
        refundAccount: type === "refund" && account.accountNumber.trim() ? account : undefined,
      });
      router.push("/tai-khoan/doi-tra");
    } catch (cause) {
      setError(errorText(cause, "Không gửi được yêu cầu."));
    } finally {
      setSaving(false);
    }
  };

  return {
    order: order.data,
    loadError: order.error,
    type,
    setType,
    quantities,
    setQuantity: (sku: string, quantity: number) => setQuantities((current) => ({ ...current, [sku]: quantity })),
    reason,
    setReason,
    description,
    setDescription,
    images,
    setImages,
    account,
    setAccount: (patch: Partial<RefundAccount>) => setAccount((current) => ({ ...current, ...patch })),
    error,
    saving,
    submit,
  };
}
