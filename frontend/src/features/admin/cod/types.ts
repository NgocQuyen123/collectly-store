export type CodState = "pending" | "matched" | "mismatch";

export type CodOrder = {
  _id: string;
  code?: string;
  totalPrice: number;
  deliveredAt?: string;
  shipment?: { trackingCode?: string };
  shippingAddress?: { receiver: string };
  codRemittance?: { amount: number; remittedAt: string; reference?: string; recordedBy?: string };
};

export type CodPage = {
  data: CodOrder[];
  total: number;
  page: number;
  limit: number;
  summary: Partial<Record<CodState, { count: number; expected: number }>>;
};

export type CodRow = { key: string; amount: number };

export type CodResult = { matched: number; mismatched: number; failed: { key: string; reason: string }[] };
