export type ShippingSender = {
  name?: string;
  phone?: string;
  address?: string;
  provinceId?: number;
  provinceName?: string;
  districtId?: number;
  wardId?: number;
  groupAddressId?: number;
  cusId?: number;
};

export type FallbackFees = { intraProvince: number; intraRegion: number; interRegion: number; extraPer500g: number };

export type ShippingSettings = {
  hasToken: boolean;
  tokenSource: "database" | "env" | "none";
  tokenHint?: string;
  sender: ShippingSender;
  defaultServiceCode?: string;
  payer?: number;
  defaultWeight?: number;
  fallbackFees: FallbackFees;
  updatedAt?: string;
};

export type ShippingSettingsInput = {
  token?: string;
  sender: ShippingSender;
  defaultServiceCode: string;
  payer: number;
  defaultWeight: number;
  fallbackFees: FallbackFees;
};

/** Kho lấy hàng trả về khi kiểm tra kết nối ViettelPost. */
export type ViettelPostInventory = ShippingSender;

export type RuleArea = { provinceId: number; provinceName?: string; wardIds: number[]; wardNames: string[] };

export type ShippingRule = {
  _id: string;
  name: string;
  areas: RuleArea[];
  minOrderValue: number;
  maxDiscount?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive: boolean;
  createdAt: string;
};

export type ShippingRuleInput = Omit<ShippingRule, "_id" | "createdAt">;

export const PAYER_OPTIONS = [
  { value: 1, label: "Shop trả cước (không thu hộ)" },
  { value: 2, label: "Thu hộ tiền hàng + cước" },
  { value: 3, label: "Thu hộ tiền hàng" },
  { value: 4, label: "Thu hộ tiền cước" },
];

export const SERVICE_OPTIONS = [
  { value: "VCN", label: "VCN — Chuyển phát nhanh" },
  { value: "VHT", label: "VHT — Hoả tốc" },
  { value: "LCOD", label: "LCOD — Tiết kiệm" },
  { value: "NCOD", label: "NCOD — Nhanh (COD)" },
];
