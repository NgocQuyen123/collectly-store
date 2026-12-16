import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { AdjustInput, InventoryLogPage, StockPage } from "./types";

export const getStock = (filters: { search: string; lowOnly: string }, page: number) =>
  api<StockPage>(`/admin/inventory?${toQuery({ ...filters, page })}`);

export const getInventoryLogs = (filters: { sku: string; type: string }, page: number) =>
  api<InventoryLogPage>(`/admin/inventory/logs?${toQuery({ ...filters, page })}`);

export const adjustStock = (input: AdjustInput) =>
  api<{ stock: number; productName: string }>("/admin/inventory/adjust", { method: "POST", body: JSON.stringify(input) });
