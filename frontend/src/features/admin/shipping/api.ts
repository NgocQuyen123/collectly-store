import { api } from "@/lib/api";
import type { ShippingRule, ShippingRuleInput, ShippingSettings, ShippingSettingsInput, ViettelPostInventory } from "./types";

export const getShippingSettings = () => api<ShippingSettings>("/admin/shipping/settings");

export const saveShippingSettings = (input: ShippingSettingsInput) =>
  api<ShippingSettings>("/admin/shipping/settings", { method: "PUT", body: JSON.stringify(input) });

/** Token trống = kiểm tra token đang lưu. */
export const testShippingConnection = (token?: string) =>
  api<ViettelPostInventory[]>("/admin/shipping/settings/test", { method: "POST", body: JSON.stringify({ token: token || undefined }) });

export const getShippingRules = () => api<ShippingRule[]>("/admin/shipping/rules");

export const createShippingRule = (input: ShippingRuleInput) =>
  api<ShippingRule>("/admin/shipping/rules", { method: "POST", body: JSON.stringify(input) });

export const updateShippingRule = (id: string, input: ShippingRuleInput) =>
  api<ShippingRule>(`/admin/shipping/rules/${id}`, { method: "PUT", body: JSON.stringify(input) });

export const setShippingRuleActive = (id: string, isActive: boolean) =>
  api<ShippingRule>(`/admin/shipping/rules/${id}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) });

export const deleteShippingRule = (id: string) => api<unknown>(`/admin/shipping/rules/${id}`, { method: "DELETE" });
