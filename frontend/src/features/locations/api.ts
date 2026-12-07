import { api } from "@/lib/api";

export type Province = {
  provinceId: number;
  provinceCode: string;
  provinceName: string;
};

export type Ward = {
  wardId: number;
  wardName: string;
  provinceId: number;
  districtId?: number;
};

export const getProvinces = (search?: string) => {
  const query = search?.trim() ? `?search=${encodeURIComponent(search.trim())}` : "";
  return api<Province[]>(`/locations/provinces${query}`);
};

export const getWards = (provinceId: number, search?: string) => {
  const params = new URLSearchParams({ provinceId: String(provinceId) });
  if (search?.trim()) params.set("search", search.trim());
  return api<Ward[]>(`/locations/wards?${params.toString()}`);
};
