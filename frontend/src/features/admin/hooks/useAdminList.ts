"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";

/** Danh sách admin có bộ lọc + phân trang: đổi bộ lọc → về trang 1 và tải lại. */
export function useAdminList<F extends Record<string, string>, T>(
  name: string,
  initial: F,
  fetcher: (filters: F, page: number) => Promise<T>,
) {
  const [filters, setFilters] = useState<F>(initial);
  const [page, setPage] = useState(1);
  const query = useApiQuery(`${name}:${JSON.stringify(filters)}:${page}`, () => fetcher(filters, page));
  return {
    ...query,
    filters,
    page,
    setPage,
    setFilter: (patch: Partial<F>) => {
      setFilters((current) => ({ ...current, ...patch }));
      setPage(1);
    },
  };
}

/** Dựng query string, bỏ giá trị rỗng. */
export function toQuery(values: Record<string, string | number | undefined>) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.toString();
}
