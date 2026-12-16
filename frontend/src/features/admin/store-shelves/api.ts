import type { ProductShelf, ShelfPromoCard } from "@/features/store/types";
import { api } from "@/lib/api";

export { getAdminProducts } from "../products/api";

export type StoreShelfInput = {
  title: string;
  subtitle?: string;
  productIds: string[];
  cards: ShelfPromoCard[];
  isActive: boolean;
};

/** Mọi kệ trang Cửa Hàng theo thứ tự hiển thị (kể cả kệ đang ẩn). */
export const getAdminStoreShelves = () => api<ProductShelf[]>("/admin/store-shelves");

export const createStoreShelf = (input: StoreShelfInput) =>
  api<ProductShelf>("/admin/store-shelves", { method: "POST", body: JSON.stringify(input) });

export const updateStoreShelf = (id: string, input: StoreShelfInput) =>
  api<ProductShelf>(`/admin/store-shelves/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteStoreShelf = (id: string) =>
  api<{ deleted: boolean }>(`/admin/store-shelves/${id}`, { method: "DELETE" });

export const setShelfVisibility = (id: string, isActive: boolean) =>
  api<ProductShelf>(`/admin/store-shelves/${id}/visibility`, {
    method: "PATCH",
    body: JSON.stringify({ isActive }),
  });

/** Lưu thứ tự mới: `ids` là toàn bộ kệ theo thứ tự từ trên xuống. */
export const reorderShelves = (ids: string[]) =>
  api<ProductShelf[]>("/admin/store-shelves/order", { method: "PATCH", body: JSON.stringify({ ids }) });
