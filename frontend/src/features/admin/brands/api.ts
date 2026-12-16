import type { Brand } from "@/features/products/types";
import { api, uploadFile } from "@/lib/api";

export type BrandInput = { name: string; slug: string; logo?: string; description?: string };

export const getAdminBrands = () => api<Brand[]>("/brands");

export const createBrand = (input: BrandInput) => api<Brand>("/brands", { method: "POST", body: JSON.stringify(input) });

export const updateBrand = (id: string, input: Partial<BrandInput>) =>
  api<Brand>(`/brands/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteBrand = (id: string) => api<{ deleted: boolean; message?: string }>(`/brands/${id}`, { method: "DELETE" });

export const uploadBrandLogo = (file: File) =>
  uploadFile<{ url: string; publicId: string }>("/brands/upload", file, "Không thể tải logo lên. Hãy kiểm tra kết nối.");
