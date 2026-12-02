import { paymentApi, publicPaymentApi } from "@/lib/api";

export type CreateOnlinePaymentRequest = {
  items: { productId: string; sku: string; quantity: number }[];
  shippingAddress: { receiver: string; phone: string; detail: string };
  source?: string;
  metadata?: Record<string, unknown>;
};

export type OnlinePayment = {
  code: string;
  amount: number;
  qrUrl: string;
  bank: string;
  accountNumber: string;
  expiresAt: string;
};

/** Tạo yêu cầu thanh toán qua backend public; server tự tính số tiền từ sản phẩm. */
export const createOnlinePayment = (request: CreateOnlinePaymentRequest) =>
  paymentApi<OnlinePayment>("/payments", {
    method: "POST",
    body: JSON.stringify(request),
  });

/** Lấy trạng thái thanh toán công khai để frontend có thể polling qua ngrok. */
export const getOnlinePaymentStatus = (code: string) =>
  publicPaymentApi<{ status: "pending" | "paid" | "expired" | "not_found" }>(
    `/payments/${encodeURIComponent(code)}/status`,
  );
