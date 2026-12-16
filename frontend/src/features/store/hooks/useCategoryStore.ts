"use client";

import { getCategories } from "@/features/categories/api";
import { useApiQuery } from "@/lib/use-api-query";
import { getCategorySections } from "../api";
import { toStoreShelf, withAnchors } from "../shelf-cards";

/**
 * Dữ liệu trang danh mục `/cua-hang/<slug>`: tìm danh mục theo slug và các section (tất cả / mới nhất / nổi bật).
 */
export function useCategoryStore(slug: string) {
  const categoriesQuery = useApiQuery("store-categories", getCategories);
  const categories = categoriesQuery.data ?? [];
  const category = categories.find((item) => item.slug === slug) ?? null;

  const shelvesQuery = useApiQuery(category ? `category-shelves:${category._id}` : null, () =>
    getCategorySections(category?._id ?? ""),
  );
  const data = shelvesQuery.data ?? [];

  return {
    category,
    shelves: withAnchors(data.map(toStoreShelf)),
    /** Không có section nào (danh mục chưa có sản phẩm đang bán) thì hiện "đang cập nhật". */
    hasProducts: data.length > 0,
    loading: categoriesQuery.loading || (category !== null && shelvesQuery.loading && !shelvesQuery.data),
    notFound: !categoriesQuery.loading && !categoriesQuery.error && category === null,
    error: categoriesQuery.error ?? shelvesQuery.error,
  };
}
