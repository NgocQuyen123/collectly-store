import { api } from "@/lib/api";
import type { StoreSettings } from "./types";

export const getStoreSettings = () => api<StoreSettings>("/admin/settings");

export const updateStoreSettings = (settings: StoreSettings) =>
  api<StoreSettings>("/admin/settings", { method: "PUT", body: JSON.stringify(settings) });
