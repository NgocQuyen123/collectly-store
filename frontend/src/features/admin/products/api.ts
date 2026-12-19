import type { Product, ProductSpec } from "@/features/products/types";
import { api, downloadFile, uploadFile } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type {
  AdminProductFilters,
  AdminProductPage,
  BulkDeleteResult,
  BulkProductInput,
  ProductImportResult,
} from "./types";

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

export const PRODUCTS_PAGE_SIZE = 20;

/** Tab "Đang bán/Đang ẩn" lọc theo trạng thái, tab "Hết hàng/Sắp hết" lọc theo tồn kho. */
function productQuery(filters: AdminProductFilters) {
  const { tab, ...rest } = filters;
  return {
    ...rest,
    status: tab === "active" || tab === "hidden" ? tab : undefined,
    stock: tab === "out" || tab === "low" ? tab : undefined,
  };
}

/** Danh sách có phân trang + lọc + số lượng từng tab. */
export const getAdminProductPage = (filters: AdminProductFilters, page: number) =>
  api<AdminProductPage>(
    `/admin/products/page?${toQuery({ ...productQuery(filters), page, limit: PRODUCTS_PAGE_SIZE })}`,
  );

/** Ẩn/hiện, nổi bật, đổi danh mục, đổi giá % cho nhiều sản phẩm. */
export const bulkUpdateProducts = (input: BulkProductInput) =>
  api<{ updated: number }>("/admin/products/bulk", { method: "POST", body: JSON.stringify(input) });

/** Xoá nhiều: sản phẩm đã có đơn chuyển sang ẩn thay vì xoá. */
export const bulkDeleteProducts = (ids: string[]) =>
  api<BulkDeleteResult>("/admin/catalog/products/bulk-delete", { method: "POST", body: JSON.stringify({ ids }) });

/** Bản sao đang ẩn, tồn kho 0, SKU/slug mới. */
export const duplicateProduct = (id: string) =>
  api<{ _id: string; name: string }>(`/admin/products/${id}/duplicate`, { method: "POST" });

/** File Excel mỗi dòng một phiên bản theo bộ lọc hiện tại (sửa giá/tồn rồi nhập lại). */
export const exportProducts = (filters: AdminProductFilters) =>
  downloadFile(
    `/admin/catalog/products/export?${toQuery(productQuery(filters))}`,
    `san-pham-${new Date().toISOString().slice(0, 10)}.xlsx`,
  );

export const importProducts = (file: File) =>
  uploadFile<ProductImportResult>("/admin/catalog/products/import", file, "Không nhập được file.");

export const uploadAdminProductImage = (file: File) =>
  uploadFile<{ url: string; publicId: string }>(
    "/products/upload",
    file,
    "Không thể tải ảnh lên Cloudinary. Hãy kiểm tra kết nối.",
  );
