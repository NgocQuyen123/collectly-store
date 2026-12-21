import type { InvoiceContent } from "@/components/invoice-sheet";
import type { InvoiceRecord } from "@/features/invoices/types";
import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { InvoicePage, PendingPage } from "./types";

export type InvoiceFilters = { search: string; status: string; sent: string; from: string; to: string };

export const getInvoices = (filters: InvoiceFilters, page: number) =>
  api<InvoicePage>(`/admin/invoices?${toQuery({ ...filters, page })}`);

export const getPendingInvoices = (filters: { search: string }, page: number) =>
  api<PendingPage>(`/admin/invoices/pending?${toQuery({ ...filters, page })}`);

export const getInvoice = (id: string) => api<InvoiceRecord>(`/admin/invoices/${id}`);

export const getOrderInvoice = (orderId: string) =>
  api<{ invoice: InvoiceRecord | null; draft: InvoiceContent | null }>(`/admin/invoices/order/${orderId}`);

export const issueInvoice = (orderId: string) =>
  api<InvoiceRecord>("/admin/invoices", { method: "POST", body: JSON.stringify({ orderId }) });

export const sendInvoice = (id: string) => api<InvoiceRecord>(`/admin/invoices/${id}/send`, { method: "POST" });

export const cancelInvoice = (id: string, reason: string) =>
  api<InvoiceRecord>(`/admin/invoices/${id}/cancel`, { method: "PATCH", body: JSON.stringify({ reason }) });
