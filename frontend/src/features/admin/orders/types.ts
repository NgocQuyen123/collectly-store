import type { Order, OrderAddress } from "@/features/orders/types";

export type AdminOrdersFilters = {
  search: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  from: string;
  to: string;
  manualReview: string;
};

export type AdminOrdersPage = {
  data: Order[];
  total: number;
  page: number;
  limit: number;
  counts?: Record<string, number>;
};

export type OrderCustomer = { _id: string; name: string; email?: string; phone?: string };

export type AdminOrderDetail = Order & {
  customer: OrderCustomer | null;
  sepayTransactionId?: string;
  referenceCode?: string;
  codRemittance?: { amount: number; remittedAt: string; reference?: string; recordedBy?: string };
};

export type WaybillDraft = {
  orderId: string;
  code?: string;
  status: string;
  receiver: OrderAddress;
  items: {
    sku: string;
    name: string;
    quantity: number;
    weight: number;
    length?: number;
    width?: number;
    height?: number;
  }[];
  weight: number;
  length: number;
  width: number;
  height: number;
  /** Sản phẩm chưa khai đủ khối lượng / kích thước. */
  missingInfo: string[];
  codAmount: number;
  productValue: number;
  serviceCode: string;
  payer: number;
  sender?: { name?: string; phone?: string; address?: string };
};

export type WaybillInput = {
  serviceCode?: string;
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  payer?: number;
  note?: string;
};

export type BulkWaybillResult = { results: { id: string; ok: boolean; trackingCode?: string; error?: string }[]; created: number };
