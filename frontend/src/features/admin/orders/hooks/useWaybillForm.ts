"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { useApiQuery } from "@/lib/use-api-query";
import { createWaybill, getWaybillDraft } from "../api";
import type { WaybillInput } from "../types";

/** Form tạo vận đơn ViettelPost: điền sẵn từ đơn và thông số sản phẩm, cho sửa khối lượng / kích thước / dịch vụ / người trả cước. */
export function useWaybillForm(orderId: string, onCreated: () => void) {
  const draft = useApiQuery(`waybill-draft:${orderId}`, () => getWaybillDraft(orderId));
  const [input, setInput] = useState<WaybillInput>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const value: WaybillInput = {
    serviceCode: input.serviceCode ?? draft.data?.serviceCode ?? "",
    weight: input.weight ?? draft.data?.weight,
    length: input.length ?? draft.data?.length,
    width: input.width ?? draft.data?.width,
    height: input.height ?? draft.data?.height,
    payer: input.payer ?? draft.data?.payer,
    note: input.note ?? "",
  };

  return {
    draft: draft.data,
    loadError: draft.error,
    value,
    set: (patch: WaybillInput) => setInput((current) => ({ ...current, ...patch })),
    error,
    saving,
    async submit() {
      if (!value.weight || value.weight <= 0) return setError("Khối lượng phải lớn hơn 0.");
      setSaving(true);
      setError("");
      try {
        await createWaybill(orderId, {
          ...value,
          note: value.note || undefined,
          serviceCode: value.serviceCode || undefined,
        });
        onCreated();
      } catch (cause) {
        setError(errorText(cause, "Không tạo được vận đơn."));
      } finally {
        setSaving(false);
      }
    },
  };
}
