"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useDebouncedValue } from "@/lib/use-debounced-value";

/** Phiên bản sản phẩm (một SKU) trả về từ ô tìm kiếm. */
export type VariantOption = {
  productId: string;
  name: string;
  sku: string;
  color?: string;
  options?: Record<string, unknown>;
  price: number;
  stock: number;
  image?: string;
};

export const variantLabel = (row: Pick<VariantOption, "color" | "options">) =>
  [row.color, ...Object.values(row.options ?? {}).map(String)].filter(Boolean).join(" · ");

/** Tìm phiên bản theo tên / SKU khi gõ (từ 2 ký tự), dùng cho phiếu nhập và tạo đơn thủ công. */
export function useVariantSearch<T extends VariantOption>(name: string, search: (term: string) => Promise<T[]>) {
  const [text, setText] = useState("");
  const term = useDebouncedValue(text.trim(), 300);
  const query = useApiQuery(term.length >= 2 ? `${name}:${term}` : null, () => search(term));
  const active = term.length >= 2;
  return {
    text,
    setText,
    results: active ? (query.data ?? []) : [],
    loading: active && query.loading,
    error: active ? query.error : undefined,
    tooShort: text.trim().length > 0 && text.trim().length < 2,
  };
}
