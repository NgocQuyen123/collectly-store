"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { getMyOrder } from "@/features/orders/api";
import type { RefundAccount } from "@/features/orders/types";
import { errorText, uploadImage } from "@/lib/api";
import { useApiQuery } from "@/lib/use-api-query";
import { createReturn, uploadReturnVideo } from "../api";

const EMPTY_ACCOUNT: RefundAccount = { bankName: "", accountNumber: "", accountName: "" };

/** Gửi yêu cầu trả hàng (UC19): chọn sản phẩm + số lượng, lý do, ảnh, tài khoản nhận hoàn tiền. */
export function useReturnForm(orderId: string) {
  const router = useRouter();
  const order = useApiQuery(orderId ? `return-order:${orderId}` : null, () => getMyOrder(orderId));
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState<{ image?: File; video?: File }>({});
  const [account, setAccount] = useState<RefundAccount>(EMPTY_ACCOUNT);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const items = (order.data?.items ?? [])
      .map((item) => ({ productId: item.productId, sku: item.sku, quantity: quantities[item.sku] ?? 0 }))
      .filter((item) => item.quantity > 0);
    if (!items.length) return setError("Vui lòng chọn sản phẩm cần trả hàng.");
    if (!reason) return setError("Vui lòng chọn lý do.");
    if (reason === "Lý do khác" && !description.trim()) return setError("Vui lòng mô tả lý do.");
    if (!evidence.image || !evidence.video) return setError("Vui lòng đính kèm một ảnh và một video.");
    if (evidence.image.size > 5 * 1024 * 1024 || evidence.video.size > 20 * 1024 * 1024)
      return setError("Ảnh tối đa 5 MB và video tối đa 20 MB.");
    if (!account.bankName.trim() || !account.accountNumber.trim() || !account.accountName.trim())
      return setError("Vui lòng nhập tài khoản nhận tiền hoàn.");
    setSaving(true);
    setError("");
    try {
      const [image, video] = await Promise.all([uploadImage(evidence.image), uploadReturnVideo(evidence.video)]);
      await createReturn({
        orderId,
        type: "refund",
        items,
        reason,
        description: description.trim() || undefined,
        images: [image],
        video,
        refundAccount: account,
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
    quantities,
    setQuantity: (sku: string, quantity: number) => setQuantities((current) => ({ ...current, [sku]: quantity })),
    reason,
    setReason,
    description,
    setDescription,
    evidence,
    setEvidence: (kind: "image" | "video", file?: File) => setEvidence((current) => ({ ...current, [kind]: file })),
    account,
    setAccount: (patch: Partial<RefundAccount>) => setAccount((current) => ({ ...current, ...patch })),
    error,
    saving,
    submit,
  };
}
