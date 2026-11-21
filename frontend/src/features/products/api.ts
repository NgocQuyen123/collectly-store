import { api } from "@/lib/api";
import type { Product } from "./types";

export const getProducts = (categoryId?: string) =>
  api<Product[]>(`/products${categoryId ? `?categoryId=${encodeURIComponent(categoryId)}` : ""}`);

export const getProduct = (id: string) => api<Product>(`/products/${id}`);
