"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { COMPARE_SLOTS } from "../compare-model";
import { getProduct, getProducts } from "../api";
import type { Product } from "../types";

const OBJECT_ID = /^[a-f\d]{24}$/i;

export function useProductCompare() {
  const initial = useSearchParams().get("san-pham");
  const [ids, setIds] = useState<string[]>(() =>
    Array.from({ length: COMPARE_SLOTS }, (_, slot) =>
      slot === 0 && initial && OBJECT_ID.test(initial) ? initial : "",
    ),
  );
  const chosen = ids.filter(Boolean);
  // Chỉ tải lại khi tập sản phẩm được chọn đổi; dữ liệu cũ được giữ để bảng không nhấp nháy.
  const query = useApiQuery(`compare:${[...chosen].sort().join(",")}`, () =>
    Promise.all(chosen.map((id) => getProduct(id).catch(() => null))),
  );
  const options = useApiQuery("compare-options", () => getProducts({ sort: "newest" }, 50));

  const loaded = new Map<string, Product>();
  for (const product of query.data ?? []) if (product) loaded.set(product._id, product);

  return {
    ids,
    /** Sản phẩm theo từng cột: null = cột trống hoặc sản phẩm không còn bán. */
    products: ids.map((id) => (id ? (loaded.get(id) ?? null) : null)),
    /** Cột đang chờ dữ liệu (đã chọn nhưng chưa có sản phẩm). */
    pending: ids.map((id) => Boolean(id) && !loaded.has(id) && query.loading),
    options: options.data?.data ?? [],
    setProduct: (slot: number, id: string) =>
      setIds((current) =>
        id && current.includes(id) ? current : current.map((value, index) => (index === slot ? id : value)),
      ),
  };
}
