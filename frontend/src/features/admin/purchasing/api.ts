import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import { getStock } from "../inventory/api";
import type {
  CreateReceiptInput,
  ReceiptFilters,
  StockReceipt,
  StockReceiptPage,
  Supplier,
  SupplierInput,
} from "./types";

export const getSuppliers = (params: { search?: string; all?: boolean }) =>
  api<Supplier[]>(`/admin/suppliers?${toQuery({ search: params.search, all: params.all ? "true" : undefined })}`);

export const createSupplier = (input: SupplierInput) =>
  api<Supplier>("/admin/suppliers", { method: "POST", body: JSON.stringify(input) });

export const updateSupplier = (id: string, input: SupplierInput) =>
  api<Supplier>(`/admin/suppliers/${id}`, { method: "PUT", body: JSON.stringify(input) });

export const setSupplierActive = (id: string, isActive: boolean) =>
  api<Supplier>(`/admin/suppliers/${id}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) });

export const getStockReceipts = (filters: ReceiptFilters, page: number) =>
  api<StockReceiptPage>(`/admin/stock-receipts?${toQuery({ ...filters, page })}`);

export const getStockReceipt = (id: string) => api<StockReceipt>(`/admin/stock-receipts/${id}`);

export const createStockReceipt = (input: CreateReceiptInput) =>
  api<StockReceipt>("/admin/stock-receipts", { method: "POST", body: JSON.stringify(input) });

/** Tìm phiên bản để thêm vào phiếu nhập (kèm tồn kho và giá vốn hiện tại). */
export const searchReceiptVariants = async (search: string) => (await getStock({ search, lowOnly: "" }, 1)).data;
