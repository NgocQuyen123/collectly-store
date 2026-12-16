import type { ReturnRequest } from "@/features/returns/types";
import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";

export type ReturnPage = { data: ReturnRequest[]; total: number; page: number; limit: number };

export const getReturns = (filters: { status: string; search: string }, page: number) =>
  api<ReturnPage>(`/admin/returns?${toQuery({ ...filters, page })}`);

export const reviewReturn = (id: string, approve: boolean, note?: string) =>
  api<ReturnRequest>(`/admin/returns/${id}/review`, { method: "PATCH", body: JSON.stringify({ approve, note }) });

export const receiveReturn = (id: string, input: { restock: boolean; returnTrackingCode?: string; note?: string }) =>
  api<ReturnRequest>(`/admin/returns/${id}/received`, { method: "PATCH", body: JSON.stringify(input) });
