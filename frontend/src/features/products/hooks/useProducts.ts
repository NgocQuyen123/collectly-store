"use client";

import { useEffect, useState } from "react";
import { getProducts } from "../api";
import type { Product } from "../types";

/** Danh sách sản phẩm đang bán, lọc theo `?category=` trên URL nếu có. */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const category = new URLSearchParams(window.location.search).get("category") ?? undefined;
    getProducts(category)
      .then((data) => {
        if (active) setProducts(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Không tải được sản phẩm.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return { products, error, loading };
}
