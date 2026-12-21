import type { Refund } from "@/features/refunds/types";
import type { RefundAccount } from "@/features/orders/types";
import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { TransactionPage } from "./types";

export const getTransactions = (filters: { matchStatus: string; search: string; from: string; to: string }, page: number) =>
  api<TransactionPage>(`/admin/payments/transactions?${toQuery({ ...filters, page })}`);

export const assignTransaction = (id: string, orderCode: string) =>
  api<unknown>(`/admin/payments/transactions/${id}/assign`, { method: "POST", body: JSON.stringify({ orderCode }) });

export type RefundPage = { data: Refund[]; total: number; page: number; limit: number; pendingAmount: number };

export const getRefunds = (filters: { status: string; search: string }, page: number) =>
  api<RefundPage>(`/admin/refunds?${toQuery({ ...filters, page })}`);

export const completeRefund = (id: string, input: { transactionRef: string; note?: string; bankAccount?: RefundAccount }) =>
  api<Refund>(`/admin/refunds/${id}/complete`, { method: "PATCH", body: JSON.stringify(input) });
