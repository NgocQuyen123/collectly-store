export interface ViettelPostResolvedAddress {
  PROVINCE_ID?: number;
  DISTRICT_ID?: number;
  WARD_ID?: number;
  ADDRESS?: string;
}

export interface ViettelPostExtraService {
  SERVICE_CODE?: string;
  SERVICE_NAME?: string;
  DESCRIPTION?: string | null;
}

export interface ViettelPostServiceResult {
  MA_DV_CHINH?: string;
  TEN_DICHVU?: string;
  GIA_CUOC?: number;
  THOI_GIAN?: string;
  EXCHANGE_WEIGHT?: number;
  EXTRA_SERVICE?: ViettelPostExtraService[];
}

export interface ViettelPostPriceAllNlpResponse {
  status?: number;
  error?: boolean;
  message?: string;
  SENDER_ADDRESS?: ViettelPostResolvedAddress;
  RECEIVER_ADDRESS?: ViettelPostResolvedAddress;
  RESULT?: ViettelPostServiceResult[];
}

export interface ViettelPostGetPriceData {
  MONEY_TOTAL_OLD?: number;
  MONEY_TOTAL?: number;
  MONEY_TOTAL_FEE?: number;
  MONEY_FEE?: number;
  MONEY_COLLECTION_FEE?: number;
  MONEY_OTHER_FEE?: number;
  MONEY_VAS?: number;
  MONEY_VAT?: number;
  KPI_HT?: number;
}

export interface ViettelPostGetPriceResponse {
  status?: number;
  error?: boolean;
  message?: string;
  data?: ViettelPostGetPriceData;
}

export interface ShippingResolvedAddress {
  provinceId: number | null;
  districtId: number | null;
  wardId: number | null;
  address: string;
}

export interface ShippingExtraService {
  serviceCode: string;
  serviceName: string;
  description: string | null;
}

export interface ShippingServiceOption {
  serviceCode: string;
  serviceName: string;
  fee: number;
  estimatedTime: string;
  exchangeWeight: number;
  extraServices: ShippingExtraService[];
}

export interface ShippingPriceEstimate {
  senderAddress: ShippingResolvedAddress | null;
  receiverAddress: ShippingResolvedAddress | null;
  services: ShippingServiceOption[];
}

export interface ShippingFeeQuote {
  moneyTotalOld: number;
  moneyTotal: number;
  moneyTotalFee: number;
  moneyFee: number;
  moneyCollectionFee: number;
  moneyOtherFee: number;
  moneyVas: number;
  moneyVat: number;
  kpiHt: number;
}
