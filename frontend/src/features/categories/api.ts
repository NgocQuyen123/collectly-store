import { api } from "@/lib/api";
import type { Category } from "./types";

export const getCategories = () => api<Category[]>("/categories");
