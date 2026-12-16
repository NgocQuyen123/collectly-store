import type { Banner } from "@/features/home/types";
import { api, uploadFile } from "@/lib/api";

export type BannerInput = Omit<Banner, "_id" | "createdAt">;

export const getAdminBanners = () => api<Banner[]>("/admin/banners");

export const createBanner = (input: BannerInput) => api<Banner>("/admin/banners", { method: "POST", body: JSON.stringify(input) });

export const updateBanner = (id: string, input: BannerInput) =>
  api<Banner>(`/admin/banners/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteBanner = (id: string) => api<{ deleted: boolean }>(`/admin/banners/${id}`, { method: "DELETE" });

export const uploadBannerImage = (file: File) =>
  uploadFile<{ url: string; publicId: string }>("/admin/banners/upload", file, "Không thể tải ảnh banner lên.");
