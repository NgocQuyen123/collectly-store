import { api } from "@/lib/api";
import type { InvoiceRecord } from "./types";

export const getMyInvoice = (orderId: string) => api<{ invoice: InvoiceRecord | null }>(`/invoices/order/${orderId}`);
