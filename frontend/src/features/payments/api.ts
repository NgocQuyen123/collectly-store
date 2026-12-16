import { paymentApi, publicPaymentApi } from "@/lib/api";
import type { CreatePaymentInput, PaymentMethod, PaymentResponse, PaymentStatus } from "./types";

/** Đặt hàng + tạo thông tin thanh toán (QR SePay / COD); server tự tính lại toàn bộ tiền. */
export const createPayment = (input: CreatePaymentInput) =>
  paymentApi<PaymentResponse>("/payments", { method: "POST", body: JSON.stringify(input) });

/** Lấy lại QR cho đơn đang chờ chuyển khoản, hoặc chuyển đơn sang COD. */
export const payExistingOrder = (orderId: string, paymentMethod: PaymentMethod) =>
  paymentApi<PaymentResponse>("/payments", { method: "POST", body: JSON.stringify({ orderId, paymentMethod }) });

/** Trạng thái thanh toán công khai để polling. */
export const getPaymentStatus = (code: string) =>
  publicPaymentApi<{ status: PaymentStatus }>(`/payments/${encodeURIComponent(code)}/status`);
