"use client";

import { getProvinces, getWards } from "@/features/locations/api";
import { useApiQuery } from "@/lib/use-api-query";

/** Danh sách Tỉnh/TP và Phường/Xã (theo tỉnh đã chọn) từ ViettelPost. */
export function useLocationPicker(provinceId?: number) {
  const provinces = useApiQuery("provinces", () => getProvinces());
  const wards = useApiQuery(provinceId ? `wards:${provinceId}` : null, () => getWards(provinceId ?? 0));
  return {
    provinces: provinces.data ?? [],
    wards: provinceId ? (wards.data ?? []) : [],
    loadingWards: wards.loading,
    error: provinces.error ?? wards.error,
  };
}
