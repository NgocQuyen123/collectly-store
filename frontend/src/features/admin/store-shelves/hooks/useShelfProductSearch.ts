"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { getAdminProducts } from "../api";

const MAX_RESULTS = 30;

/** Tìm sản phẩm để thêm vào kệ: gõ từ khoá rồi bấm Tìm (bỏ trống = sản phẩm mới nhất). */
export function useShelfProductSearch() {
  const [keyword, setKeyword] = useState("");
  const [submitted, setSubmitted] = useState("");
  const query = useApiQuery(`admin-shelf-products:${submitted}`, () =>
    getAdminProducts({ search: submitted || undefined }),
  );
  return {
    keyword,
    setKeyword,
    search: () => setSubmitted(keyword.trim()),
    results: (query.data ?? []).slice(0, MAX_RESULTS),
    loading: query.loading,
    error: query.error,
  };
}
