import { api } from "@/lib/api";
import type { Coupon, CouponInput, CouponStats } from "./types";

export const getCoupons = () => api<Coupon[]>("/admin/coupons");

export const getCouponStats = (id: string) => api<CouponStats>(`/admin/coupons/${id}/stats`);

export const createCoupon = (input: CouponInput) => api<Coupon>("/admin/coupons", { method: "POST", body: JSON.stringify(input) });

export const updateCoupon = (id: string, input: CouponInput) =>
  api<Coupon>(`/admin/coupons/${id}`, { method: "PUT", body: JSON.stringify(input) });

export const setCouponActive = (id: string, isActive: boolean) =>
  api<Coupon>(`/admin/coupons/${id}/status`, { method: "PATCH", body: JSON.stringify({ isActive }) });
