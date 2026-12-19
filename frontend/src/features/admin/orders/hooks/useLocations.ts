"use client";

import { getProvinces, getWards } from "@/features/locations/api";
import { useApiQuery } from "@/lib/use-api-query";

/** Tỉnh/TP và Phường/Xã (theo tỉnh đã chọn) cho ô địa chỉ của đơn hàng. */
export function useLocations(provinceId?: number) {
  const provinces = useApiQuery("admin-order-provinces", () => getProvinces());
  const wards = useApiQuery(provinceId ? `admin-order-wards:${provinceId}` : null, () => getWards(provinceId ?? 0));
  return {
    provinces: provinces.data ?? [],
    wards: provinceId ? (wards.data ?? []) : [],
    loadingWards: !!provinceId && wards.loading,
    error: provinces.error ?? wards.error,
  };
}
