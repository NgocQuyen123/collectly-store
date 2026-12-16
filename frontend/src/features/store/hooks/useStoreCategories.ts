"use client";

import { getCategories } from "@/features/categories/api";
import type { Category } from "@/features/categories/types";
import { useApiQuery } from "@/lib/use-api-query";

/** Danh mục gốc (cấp 1) lấy từ database, sắp theo thứ tự hiển thị — dùng cho hàng danh mục đầu trang Cửa Hàng. */
export function useStoreCategories() {
  const { data, error, loading } = useApiQuery("store-categories", getCategories);
  const categories: Category[] = (data ?? [])
    .filter((category) => !category.parentId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return { categories, error, loading };
}
