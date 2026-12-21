"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useAdminAction } from "../../hooks/useAdminAction";
import type { VariantOption } from "../../hooks/useVariantSearch";
import { adminOrderPath, editOrder, previewOrderEdit } from "../api";
import { draftFromOrder, editInput, type EditDraft } from "../order-edit-model";
import { addDraftLine, type AddressDraft } from "../order-form-model";
import type { AdminEditOrderInput, AdminOrderDetail } from "../types";

/** Sửa đơn (nhân viên): bản nháp từ đơn hiện tại, xem trước tiền / hoàn tiền / huỷ vận đơn, lưu. */
export function useOrderEditForm(order: AdminOrderDetail) {
  const router = useRouter();
  const action = useAdminAction();
  const [draft, setDraft] = useState<EditDraft>(() => draftFromOrder(order));
  const [saved, setSaved] = useState(false);
  const update = (patch: Partial<EditDraft>) => setDraft((current) => ({ ...current, ...patch }));

  const checked = editInput(draft, order);
  // Lý do chỉ ghi lịch sử, không ảnh hưởng tiền → bỏ khỏi khoá xem trước để không gọi lại khi gõ.
  const previewBody = checked.input ? JSON.stringify({ ...checked.input, reason: undefined }) : "";
  const previewKey = useDebouncedValue(previewBody, 400);
  const preview = useApiQuery(previewKey ? `order-edit:${order._id}:${previewKey}` : null, () =>
    previewOrderEdit(order._id, JSON.parse(previewKey) as AdminEditOrderInput),
  );

  return {
    draft,
    update,
    action,
    invalid: checked.error,
    unchanged: !!checked.empty,
    preview: checked.input ? preview.data : undefined,
    previewError: checked.input ? preview.error : undefined,
    previewLoading: !!checked.input && (previewKey !== previewBody || preview.loading),
    saving: action.busy || saved,
    setAddress: (patch: Partial<AddressDraft>) =>
      setDraft((current) => ({ ...current, address: { ...current.address, ...patch } })),
    addLine: (variant: VariantOption) =>
      setDraft((current) => ({ ...current, lines: addDraftLine(current.lines, variant) })),
    setQuantity: (sku: string, quantity: string) =>
      setDraft((current) => ({
        ...current,
        lines: current.lines.map((line) => (line.sku === sku ? { ...line, quantity } : line)),
      })),
    removeLine: (sku: string) =>
      setDraft((current) => ({ ...current, lines: current.lines.filter((line) => line.sku !== sku) })),
    reset: () => setDraft(draftFromOrder(order)),
    async save() {
      if (!checked.input) {
        action.setNotice({ tone: "error", text: checked.error ?? "Chưa có thay đổi nào." });
        return;
      }
      const input = checked.input;
      const result = await action.run(() => editOrder(order._id, input));
      if (!result) return;
      setSaved(true);
      router.push(`${adminOrderPath(order._id)}&edited=1`);
    },
  };
}
