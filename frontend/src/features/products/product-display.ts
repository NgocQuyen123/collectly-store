import type { Product } from "./types";

/** Tên danh mục hiển thị; backend chưa populate thì dùng nhãn chung. */
export const productCategoryName = (product: Product) =>
  typeof product.categoryId === "string" ? "Công nghệ" : (product.categoryId?.name ?? "Công nghệ");

export const lowestPrice = (product: Product) => Math.min(...product.variants.map((variant) => variant.price));

/** Biến thể mặc định khi mở trang: còn hàng đầu tiên, nếu không có thì biến thể đầu. */
export const defaultVariant = (product: Product) =>
  product.variants.find((variant) => variant.stock > 0) ?? product.variants[0];
