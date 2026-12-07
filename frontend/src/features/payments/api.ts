import { paymentApi, publicPaymentApi } from "@/lib/api";

export type PaymentMethod = "bank" | "cod";

export type CreatePaymentShippingInput = {
  mode?: "nlp" | "ids";
  orderService?: string;
  serviceName?: string;
  orderServiceAdd?: string;
  receiverProvince?: number;
  receiverDistrict?: number;
  receiverWard?: number;
  productWeight?: number;
  productType?: "TH" | "HH";
  nationalType?: 0 | 1;
};

export type CreateOnlinePaymentRequest = {
  items: { productId: string; sku: string; quantity: number }[];
  shippingAddress: {
    receiver: string;
    phone: string;
    detail: string;
    provinceId?: number;
    provinceName?: string;
    districtId?: number;
    wardId?: number;
    wardName?: string;
  };
  paymentMethod?: PaymentMethod;
  shipping?: CreatePaymentShippingInput;
  source?: string;
  metadata?: Record<string, unknown>;
};

export type OrderShippingInfo = {
  provider: string;
  serviceCode?: string;
  serviceName?: string;
  orderServiceAdd?: string;
  estimatedTime?: string;
  productWeight?: number;
  provinceId?: number;
  districtId?: number;
  wardId?: number;
  moneyCollectionFee?: number;
  moneyVat?: number;
  kpiHt?: number;
};

export type OnlinePayment = {
  paymentMethod: PaymentMethod;
  code: string;
  subtotal: number;
  shippingFee: number;
  codAmount: number;
  amount: number;
  qrUrl?: string;
  bank?: string;
  accountNumber?: string;
  expiresAt?: string;
  shipping?: OrderShippingInfo;
};

/** Tạo đơn thanh toán online (QR SePay) hoặc COD qua backend; server tự tính lại tiền hàng và phí ship. */
export const createOnlinePayment = (request: CreateOnlinePaymentRequest) =>
  paymentApi<OnlinePayment>("/payments", {
    method: "POST",
    body: JSON.stringify(request),
  });

/** Lấy trạng thái thanh toán công khai để frontend có thể polling. */
export const getOnlinePaymentStatus = (code: string) =>
  publicPaymentApi<{ status: "pending" | "paid" | "expired" | "not_found" }>(
    `/payments/${encodeURIComponent(code)}/status`,
  );
