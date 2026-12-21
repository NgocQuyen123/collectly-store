"use client";

import { useApiQuery } from "@/lib/use-api-query";
import { getCategories } from "../api";

/** Danh mục sắp theo thứ tự hiển thị. */
export function useCategories() {
  const { data, error } = useApiQuery("categories", getCategories);
  const categories = [...(data ?? [])].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return { categories, roots: categories.filter((category) => !category.parentId), error, loading: !data && !error };
}
