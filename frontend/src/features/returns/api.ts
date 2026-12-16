import { api } from "@/lib/api";
import type { ReturnInput, ReturnRequest } from "./types";

export const getMyReturns = () => api<ReturnRequest[]>("/returns/me");

export const cancelReturn = (id: string) => api<ReturnRequest>(`/returns/me/${id}/cancel`, { method: "PATCH" });

export const createReturn = (input: ReturnInput) =>
  api<ReturnRequest>("/returns", { method: "POST", body: JSON.stringify(input) });
