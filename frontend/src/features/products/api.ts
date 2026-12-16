import { api } from "@/lib/api";
import { catalogQuery } from "./catalog-filters";
import type { CatalogFilters, Product, ProductPage, ProductSuggestion } from "./types";

export const getProducts = (filters: Partial<CatalogFilters>, limit = 12) =>
  api<ProductPage>(`/products?${catalogQuery(filters, limit)}`);

export const suggestProducts = (q: string) =>
  api<ProductSuggestion[]>(`/products/suggest?q=${encodeURIComponent(q)}`);

export const getProduct = (id: string) => api<Product>(`/products/${encodeURIComponent(id)}`);

export const getRelatedProducts = (id: string) => api<Product[]>(`/products/${encodeURIComponent(id)}/related`);

export const recordProductView = (id: string) =>
  api<{ ok: boolean }>(`/products/${encodeURIComponent(id)}/view`, { method: "POST" });
