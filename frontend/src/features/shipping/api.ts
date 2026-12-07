import { api } from "@/lib/api";

export type CalculateShippingPricesRequest = {
  senderAddress?: string;
  receiverAddress: string;
  receiverProvince?: number;
  productType?: "TH" | "HH";
  productWeight: number;
  productPrice?: number;
  moneyCollection?: number;
  type?: 0 | 1;
  productLength?: number;
  productWidth?: number;
  productHeight?: number;
};

export type ShippingResolvedAddress = {
  provinceId: number | null;
  districtId: number | null;
  wardId: number | null;
  address: string;
};

export type ShippingExtraService = {
  serviceCode: string;
  serviceName: string;
  description: string | null;
};

export type ShippingServiceOption = {
  serviceCode: string;
  serviceName: string;
  fee: number;
  estimatedTime: string;
  exchangeWeight: number;
  extraServices: ShippingExtraService[];
};

export type ShippingPriceEstimate = {
  senderAddress: ShippingResolvedAddress | null;
  receiverAddress: ShippingResolvedAddress | null;
  services: ShippingServiceOption[];
};

export type CalculateShippingPriceByIdsRequest = {
  senderProvince?: number;
  senderDistrict?: number;
  senderWard?: number;
  receiverProvince: number;
  receiverDistrict: number;
  receiverWard: number;
  productType?: "TH" | "HH";
  productWeight: number;
  productPrice?: number;
  moneyCollection?: number;
  nationalType?: 0 | 1;
  productLength?: number;
  productWidth?: number;
  productHeight?: number;
  orderService: string;
  orderServiceAdd?: string;
};

export type ShippingFeeQuote = {
  moneyTotalOld: number;
  moneyTotal: number;
  moneyTotalFee: number;
  moneyFee: number;
  moneyCollectionFee: number;
  moneyOtherFee: number;
  moneyVas: number;
  moneyVat: number;
  kpiHt: number;
};

export const calculateShippingPrices = (request: CalculateShippingPricesRequest) =>
  api<ShippingPriceEstimate>("/shipping/prices", {
    method: "POST",
    body: JSON.stringify(request),
  });

export const calculateShippingPriceByIds = (
  request: CalculateShippingPriceByIdsRequest,
) =>
  api<ShippingFeeQuote>("/shipping/price", {
    method: "POST",
    body: JSON.stringify(request),
  });
