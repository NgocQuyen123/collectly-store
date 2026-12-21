import type { OrderAddress, PaymentMethod } from "@/features/orders/types";

export type { PaymentMethod };

export type PaymentResponse = {
  orderId: string;
  paymentMethod: PaymentMethod;
  code: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  codAmount: number;
  amount: number;
  qrUrl?: string;
  bank?: string;
  accountNumber?: string;
  expiresAt?: string;
};

export type CheckoutItem = { productId: string; sku: string; quantity: number };

export type CreatePaymentInput = {
  items: CheckoutItem[];
  shippingAddress: OrderAddress;
  paymentMethod: PaymentMethod;
  shipping?: { orderService?: string; serviceName?: string };
  couponCode?: string;
  note?: string;
  source?: string;
};

/** `partial` = khách đã chuyển nhưng còn thiếu tiền. */
export type PaymentStatus = "pending" | "partial" | "paid" | "expired" | "not_found";

export type PaymentStatusResult = { status: PaymentStatus; received?: number; total?: number };
