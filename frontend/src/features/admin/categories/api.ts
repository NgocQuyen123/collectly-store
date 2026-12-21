import type { Category } from "@/features/categories/types";
import { api, uploadFile } from "@/lib/api";

export type CategoryInput = {
  name: string;
  slug: string;
  image?: string;
  order?: number;
  parentId?: string | null;
};

export const getAdminCategories = () => api<Category[]>("/categories");

export const createAdminCategory = (category: CategoryInput) =>
  api<Category>("/categories", { method: "POST", body: JSON.stringify(category) });

export const updateAdminCategory = (id: string, category: CategoryInput) =>
  api<Category>(`/categories/${id}`, { method: "PATCH", body: JSON.stringify(category) });

/** Danh mục còn sản phẩm / danh mục con thì backend từ chối kèm thông báo. */
export const deleteAdminCategory = (id: string) =>
  api<{ deleted: boolean; message?: string }>(`/categories/${id}`, { method: "DELETE" });

export const uploadAdminCategoryImage = (file: File) =>
  uploadFile<{ url: string; publicId: string }>("/categories/upload", file, "Không thể tải ảnh lên. Hãy kiểm tra kết nối.");
