export type UserAddress = {
  _id: string;
  receiver: string;
  phone: string;
  detail: string;
  provinceId?: number;
  provinceName?: string;
  districtId?: number;
  wardId?: number;
  wardName?: string;
  isDefault: boolean;
};

export type AddressInput = {
  receiver: string;
  phone: string;
  detail: string;
  provinceId: number;
  provinceName: string;
  districtId?: number;
  wardId: number;
  wardName: string;
  isDefault?: boolean;
};

export type UserProfile = {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  avatar?: string;
  role: "customer" | "staff" | "admin";
  emailVerified?: boolean;
  addresses?: UserAddress[];
  createdAt?: string;
};

export const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;

/** Địa chỉ đầy đủ một dòng: số nhà, phường/xã, tỉnh/thành. */
export const formatAddress = (address: Pick<UserAddress, "detail" | "wardName" | "provinceName">) =>
  [address.detail, address.wardName, address.provinceName].filter(Boolean).join(", ");
