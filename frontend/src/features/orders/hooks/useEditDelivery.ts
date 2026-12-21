"use client";

import { useState } from "react";
import { getProvinces, getWards } from "@/features/locations/api";
import { errorText } from "@/lib/api";
import { useApiQuery } from "@/lib/use-api-query";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { editMyOrder, previewMyOrderEdit } from "../api";
import {
  deliveryDraftFrom,
  deliveryEditInput,
  isPickupOrder,
  validateDelivery,
  type DeliveryDraft,
  type DeliveryErrors,
} from "../edit-delivery-model";
import type { CustomerEditInput, CustomerEditSummary, CustomerOrderDetail } from "../types";

type EditResult = CustomerEditSummary & { order: CustomerOrderDetail };

/**
 * Khách sửa người nhận / địa chỉ / ghi chú khi đơn chưa "Đang giao".
 * Xem trước phí ship và tổng mới (trễ 400ms sau lần gõ cuối) trước khi lưu.
 */
export function useEditDelivery(order: CustomerOrderDetail, onDone: (result: EditResult) => void) {
  const pickup = isPickupOrder(order);
  const [draft, setDraft] = useState<DeliveryDraft>(() => deliveryDraftFrom(order));
  const [errors, setErrors] = useState<DeliveryErrors>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const provinces = useApiQuery(pickup ? null : "provinces", () => getProvinces());
  const wards = useApiQuery(!pickup && draft.provinceId ? `wards:${draft.provinceId}` : null, () =>
    getWards(draft.provinceId),
  );

  const input = deliveryEditInput(order, draft);
  const valid = Object.keys(validateDelivery(draft, pickup)).length === 0;
  const inputKey = input && valid ? JSON.stringify(input) : "";
  const previewKey = useDebouncedValue(inputKey, 400);
  const preview = useApiQuery(previewKey ? `order-edit-preview:${order._id}:${previewKey}` : null, () =>
    previewMyOrderEdit(order._id, JSON.parse(previewKey) as CustomerEditInput),
  );
  const previewing = Boolean(inputKey) && (inputKey !== previewKey || preview.loading);
  const settled = Boolean(inputKey) && !previewing;

  const set = (patch: Partial<DeliveryDraft>) => setDraft((current) => ({ ...current, ...patch }));

  return {
    pickup,
    draft,
    errors,
    saving,
    error: error || provinces.error || wards.error || "",
    provinces: provinces.data ?? [],
    wards: draft.provinceId ? (wards.data ?? []) : [],
    loadingWards: wards.loading,
    changed: Boolean(input),
    previewing,
    summary: settled ? preview.data : undefined,
    previewError: settled ? preview.error : undefined,
    set,
    selectProvince(id: number) {
      const province = provinces.data?.find((item) => item.provinceId === id);
      set({
        provinceId: id,
        provinceName: province?.provinceName ?? "",
        wardId: 0,
        wardName: "",
        districtId: undefined,
      });
    },
    selectWard(id: number) {
      const ward = wards.data?.find((item) => item.wardId === id);
      set({ wardId: id, wardName: ward?.wardName ?? "", districtId: ward?.districtId });
    },
    async submit() {
      const found = validateDelivery(draft, pickup);
      setErrors(found);
      if (Object.keys(found).length) return;
      if (!input) {
        setError("Bạn chưa thay đổi thông tin nào.");
        return;
      }
      setSaving(true);
      setError("");
      try {
        onDone(await editMyOrder(order._id, input));
      } catch (cause) {
        setError(errorText(cause, "Không lưu được thay đổi."));
        setSaving(false);
      }
    },
  };
}
