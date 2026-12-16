import type { Product, ProductSpec } from "@/features/products/types";
import { api, uploadFile } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";

export { getAdminCategories } from "../categories/api";
export { getAdminBrands } from "../brands/api";

export type AdminProductVariantPayload = {
  sku: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  options?: Record<string, string>;
  color: { name: string; hex: string; images: { url: string; alt?: string }[] };
};

export type CreateProductPayload = {
  name: string;
  slug: string;
  categoryId: string;
  brandId?: string | null;
  description?: string;
  /** URL ảnh bìa; chuỗi rỗng = bỏ ảnh bìa. */
  coverImage?: string;
  isActive?: boolean;
  isFeatured?: boolean;
  weight: number;
  length?: number;
  width?: number;
  height?: number;
  specs?: ProductSpec[];
  variants: AdminProductVariantPayload[];
};

/** Danh sách sản phẩm quản trị (gồm sản phẩm đang ẩn). */
export const getAdminProducts = (params: { categoryId?: string; search?: string }) =>
  api<Product[]>(`/admin/products?${toQuery(params)}`);

export const getAdminProduct = (id: string) => api<Product>(`/admin/products/${id}`);

export const createAdminProduct = (product: CreateProductPayload) =>
  api<Product>("/products", { method: "POST", body: JSON.stringify(product) });

export const updateAdminProduct = (id: string, product: Partial<CreateProductPayload>) =>
  api<Product>(`/products/${id}`, { method: "PATCH", body: JSON.stringify(product) });

/** Sản phẩm đã có đơn hàng không bị xoá mà chuyển sang ẩn (`hidden: true`). */
export const deleteAdminProduct = (id: string) =>
  api<{ deleted: boolean; hidden: boolean; message?: string }>(`/products/${id}`, { method: "DELETE" });

export const uploadAdminProductImage = (file: File) =>
  uploadFile<{ url: string; publicId: string }>(
    "/products/upload",
    file,
    "Không thể tải ảnh lên Cloudinary. Hãy kiểm tra kết nối.",
  );
