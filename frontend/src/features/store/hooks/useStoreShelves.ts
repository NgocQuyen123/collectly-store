"use client";

import { useApiQuery } from "@/lib/use-api-query";
import { getStoreShelves } from "../api";
import { toStoreShelf } from "../shelf-cards";

/** Kệ sản phẩm admin đã chọn; `shelves` rỗng khi chưa cấu hình (trang dùng kệ trưng bày tĩnh). */
export function useStoreShelves() {
  const { data, error, loading } = useApiQuery("store-shelves", getStoreShelves);
  return { shelves: (data ?? []).map(toStoreShelf), error, loading };
}
