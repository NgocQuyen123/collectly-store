import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { CodPage, CodResult, CodRow } from "./types";

export const getCodOrders = (filters: { state: string; search: string }, page: number) =>
  api<CodPage>(`/admin/cod?${toQuery({ ...filters, page })}`);

export const recordCod = (rows: CodRow[], reference?: string) =>
  api<CodResult>("/admin/cod", { method: "POST", body: JSON.stringify({ rows, reference: reference || undefined }) });

export const undoCod = (id: string) => api<{ success: boolean }>(`/admin/cod/${id}`, { method: "DELETE" });
