export interface ViettelPostApiResponse<T> {
  status?: number;
  error?: boolean;
  message?: string;
  data?: T[];
}

export interface ViettelPostProvinceItem {
  PROVINCE_ID?: number;
  PROVINCE_CODE?: string;
  PROVINCE_NAME?: string;
  WPROVINCE_NAME?: string;
}

export interface Province {
  provinceId: number;
  provinceCode: string;
  provinceName: string;
}

export interface ViettelPostWardItem {
  WARDS_ID?: number;
  WARDS_NAME?: string;
  DISTRICT_ID?: number;
  PROVINCE_ID?: number;
}

export interface Ward {
  wardId: number;
  wardName: string;
  provinceId: number;
  districtId?: number;
}
