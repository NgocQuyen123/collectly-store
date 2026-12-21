import type { InvoiceRecord } from "@/features/invoices/types";

export type InvoicePage = {
  data: InvoiceRecord[];
  total: number;
  page: number;
  limit: number;
  summary: { count: number; amount: number };
};

export type PendingPage = {
  data: {
    _id: string;
    code?: string;
    totalPrice: number;
    createdAt: string;
    paidAt?: string;
    paymentMethod: "bank" | "cod";
    shippingAddress: { receiver: string; phone: string };
  }[];
  total: number;
  page: number;
  limit: number;
};
