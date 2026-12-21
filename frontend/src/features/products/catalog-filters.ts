import type { CatalogFilters } from "./types";

const TEXT_KEYS = ["q", "category", "brand", "minPrice", "maxPrice", "minRating", "color", "storage", "ram"] as const;

/** Query string gửi backend / ghi lên URL; bỏ giá trị rỗng. */
export function catalogQuery(filters: Partial<CatalogFilters>, limit?: number) {
  const params = new URLSearchParams();
  for (const key of TEXT_KEYS) {
    const value = filters[key]?.trim();
    if (value) params.set(key, value);
  }
  if (filters.sort) params.set("sort", filters.sort);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  if (limit) params.set("limit", String(limit));
  return params.toString();
}
