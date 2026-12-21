import type { InvoiceView } from "@/components/invoice-sheet";

export type InvoiceRecord = InvoiceView & {
  _id: string;
  orderId: string;
  number: number;
  issuedAt: string;
  status: "issued" | "cancelled";
  issuedBy?: string;
  sentAt?: string;
  sentTo?: string;
  sendCount?: number;
};
