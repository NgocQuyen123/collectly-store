import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { AdjustInput, InventoryLogPage, SetCostInput, StockPage } from "./types";

export const getStock = (filters: { search: string; lowOnly: string }, page: number) =>
  api<StockPage>(`/admin/inventory?${toQuery({ ...filters, page })}`);

export const getInventoryLogs = (filters: { sku: string; type: string }, page: number) =>
  api<InventoryLogPage>(`/admin/inventory/logs?${toQuery({ ...filters, page })}`);

export const adjustStock = (input: AdjustInput) =>
  api<{ stock: number; productName: string }>("/admin/inventory/adjust", {
    method: "POST",
    body: JSON.stringify(input),
  });

/** Đặt giá vốn tay cho hàng tồn từ trước khi có phiếu nhập (phiếu nhập sau đó tính bình quân tiếp). */
export const setStockCost = (input: SetCostInput) =>
  api<{ sku: string; costPrice: number }>("/admin/inventory/cost", { method: "PUT", body: JSON.stringify(input) });
