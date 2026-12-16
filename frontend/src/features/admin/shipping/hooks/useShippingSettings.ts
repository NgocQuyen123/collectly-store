"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { getShippingSettings, saveShippingSettings, testShippingConnection } from "../api";
import type { ShippingSettings, ShippingSettingsInput, ViettelPostInventory } from "../types";

const toInput = (settings: ShippingSettings): ShippingSettingsInput => ({
  sender: settings.sender ?? {},
  defaultServiceCode: settings.defaultServiceCode || "VCN",
  payer: settings.payer || 1,
  defaultWeight: settings.defaultWeight || 500,
  fallbackFees: settings.fallbackFees,
});

/** Cấu hình ViettelPost: form sửa từ bản đã lưu, kiểm tra kết nối, lưu. */
export function useShippingSettings() {
  const query = useApiQuery("shipping-settings", getShippingSettings);
  const action = useAdminAction();
  const [draft, setDraft] = useState<ShippingSettingsInput | null>(null);
  const [token, setToken] = useState("");
  const [inventories, setInventories] = useState<ViettelPostInventory[] | null>(null);
  const form = draft ?? (query.data ? toInput(query.data) : null);

  const patch = (change: Partial<ShippingSettingsInput>) => form && setDraft({ ...form, ...change });

  async function test() {
    const result = await action.run(() => testShippingConnection(token.trim()), (list) => `Kết nối thành công — ${list.length} kho lấy hàng.`);
    if (result) setInventories(result);
  }

  async function save() {
    if (!form) return;
    const saved = await action.run(() => saveShippingSettings({ ...form, token: token.trim() || undefined }), "Đã lưu cấu hình vận chuyển.");
    if (saved) {
      setToken("");
      setDraft(null);
      query.setData(saved);
    }
  }

  return { query, action, form, patch, token, setToken, inventories, test, save };
}
