"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { searchOrderCustomers } from "../api";

/** Tìm khách theo tên / SĐT / email khi gõ (từ 2 ký tự). */
export function useCustomerSearch() {
  const [text, setText] = useState("");
  const term = useDebouncedValue(text.trim(), 300);
  const active = term.length >= 2;
  const query = useApiQuery(active ? `manual-customers:${term}` : null, () => searchOrderCustomers(term));
  return {
    text,
    setText,
    results: active ? (query.data ?? []) : [],
    loading: active && query.loading,
    error: active ? query.error : undefined,
    searched: active && !query.loading,
  };
}
