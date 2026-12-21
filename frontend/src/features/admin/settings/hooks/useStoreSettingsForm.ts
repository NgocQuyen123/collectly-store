"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { getStoreSettings, updateStoreSettings } from "../api";
import type { StoreSettings } from "../types";

/** Ô số giữ dạng chuỗi khi đang gõ (cho phép xoá trống), chuyển sang số lúc lưu. */
type Draft = Omit<StoreSettings, "lowStockThreshold" | "orderExpireMinutes"> & {
  lowStockThreshold: string;
  orderExpireMinutes: string;
};

const toDraft = (settings: StoreSettings): Draft => ({
  ...settings,
  lowStockThreshold: String(settings.lowStockThreshold),
  orderExpireMinutes: String(settings.orderExpireMinutes),
});

/** Kiểm tra giống backend để báo lỗi ngay trên form. */
export function validateSettings(draft: Draft): { value?: StoreSettings; error?: string } {
  const lowStockThreshold = Number(draft.lowStockThreshold);
  const orderExpireMinutes = Number(draft.orderExpireMinutes);
  if (
    draft.lowStockThreshold.trim() === "" ||
    !Number.isInteger(lowStockThreshold) ||
    lowStockThreshold < 0 ||
    lowStockThreshold > 1000
  )
    return { error: "Ngưỡng sắp hết hàng phải là số nguyên từ 0 đến 1000." };
  if (!Number.isInteger(orderExpireMinutes) || orderExpireMinutes < 5 || orderExpireMinutes > 1440)
    return { error: "Thời gian giữ đơn phải là số nguyên từ 5 đến 1440 phút." };
  return { value: { ...draft, lowStockThreshold, orderExpireMinutes } };
}

export function useStoreSettingsForm() {
  const query = useApiQuery("admin-store-settings", getStoreSettings);
  const action = useAdminAction();
  const [edits, setEdits] = useState<Partial<Draft>>({});
  const value = query.data ? { ...toDraft(query.data), ...edits } : undefined;

  return {
    value,
    error: query.error,
    action,
    set: (patch: Partial<Draft>) => setEdits((current) => ({ ...current, ...patch })),
    async save() {
      if (!value) return;
      const checked = validateSettings(value);
      if (!checked.value) {
        action.setNotice({ tone: "error", text: checked.error ?? "Dữ liệu không hợp lệ." });
        return;
      }
      const settings = checked.value;
      await action.run(async () => {
        const saved = await updateStoreSettings(settings);
        query.setData(saved);
        setEdits({});
      }, "Đã lưu cài đặt.");
    },
  };
}
