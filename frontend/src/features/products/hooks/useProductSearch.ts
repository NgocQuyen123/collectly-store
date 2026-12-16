"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { suggestProducts } from "../api";
import type { ProductSuggestion } from "../types";

const DEBOUNCE_MS = 250;

/** Ô tìm kiếm trên thanh điều hướng: gợi ý khi gõ, Enter mở sản phẩm khớp nhất (UC09). Không còn trang danh sách `/san-pham`. */
export function useProductSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [result, setResult] = useState<{ keyword: string; items: ProductSuggestion[] }>({ keyword: "", items: [] });
  const trimmed = keyword.trim();

  useEffect(() => {
    if (!trimmed) return;
    let active = true;
    const timer = window.setTimeout(() => {
      suggestProducts(trimmed)
        .then((items) => {
          if (active) setResult({ keyword: trimmed, items });
        })
        .catch(() => {
          if (active) setResult({ keyword: trimmed, items: [] });
        });
    }, DEBOUNCE_MS);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [trimmed]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => {
    setOpen(false);
    setKeyword("");
  };

  const suggestions = trimmed && result.keyword === trimmed ? result.items : [];

  const submit = () => {
    const best = suggestions[0];
    if (!best) return;
    router.push(`/san-pham/${best._id}`);
    close();
  };

  return {
    open,
    openSearch: () => setOpen(true),
    close,
    keyword,
    setKeyword,
    submit,
    suggestions,
    searching: !!trimmed && result.keyword !== trimmed,
  };
}
