import { api } from "@/lib/api";
import type { ProductShelf } from "./types";

/** Kệ đang bật của trang Cửa Hàng, đã kèm sản phẩm. */
export const getStoreShelves = () => api<ProductShelf[]>("/store-shelves");

/** Section của trang danh mục: tất cả các phiên bản / sản phẩm mới nhất / sản phẩm nổi bật. */
export const getCategorySections = (categoryId: string) =>
  api<ProductShelf[]>(`/store-shelves/categories/${encodeURIComponent(categoryId)}`);
