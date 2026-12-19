"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { getProduct, suggestProducts } from "../api";

export function useProductCompare() {
  const initial = useSearchParams().get("san-pham");
  const [ids, setIds] = useState([initial && /^[a-f\d]{24}$/i.test(initial) ? initial : "", "", ""]);
  const query = useApiQuery(`compare:${ids.join(",")}`, () =>
    Promise.all(ids.map(async (id) => id ? getProduct(id).catch(() => null) : null)),
  );
  return {
    ids,
    products: query.loading ? undefined : query.data,
    loading: query.loading,
    setProduct: (index: number, id: string) =>
      setIds((current) => id && current.includes(id) ? current : current.map((value, slot) => slot === index ? id : value)),
  };
}

export function useCompareSearch() {
  const [search, setSearch] = useState("");
  const keyword = search.trim();
  const results = useApiQuery(keyword.length >= 2 ? `compare-search:${keyword}` : null, () => suggestProducts(keyword));
  return { search, setSearch, results };
}
