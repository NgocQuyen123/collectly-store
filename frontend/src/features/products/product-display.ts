import type { Product, ProductVariant, VariantColor } from "./types";

/** Tên danh mục hiển thị; backend chưa populate thì dùng nhãn chung. */
export const productCategoryName = (product: Product) =>
  typeof product.categoryId === "string" ? "Công nghệ" : (product.categoryId?.name ?? "Công nghệ");

export const productBrandName = (product: Product) =>
  product.brandId && typeof product.brandId === "object" ? product.brandId.name : "";

export const lowestPrice = (product: Product) => Math.min(...product.variants.map((variant) => variant.price));

/** Giá gốc của biến thể rẻ nhất (nếu đang giảm giá). */
export function lowestCompareAt(product: Product) {
  const cheapest = product.variants.reduce((best, variant) => (variant.price < best.price ? variant : best));
  return cheapest.compareAtPrice && cheapest.compareAtPrice > cheapest.price ? cheapest.compareAtPrice : undefined;
}

export const inStock = (product: Product) => product.variants.some((variant) => variant.stock > 0);

/** Biến thể mặc định khi mở trang: còn hàng đầu tiên, nếu không có thì biến thể đầu. */
export const defaultVariant = (product: Product) =>
  product.variants.find((variant) => variant.stock > 0) ?? product.variants[0];

export const variantImage = (variant?: ProductVariant) => variant?.color?.images?.[0]?.url;

export const productImage = (product: Product) =>
  variantImage(defaultVariant(product)) ?? product.variants.map(variantImage).find(Boolean);

/** Các màu khác nhau của sản phẩm (theo tên), giữ thứ tự xuất hiện. */
export function productColors(product: Product): VariantColor[] {
  const seen = new Map<string, VariantColor>();
  for (const variant of product.variants) {
    if (variant.color?.name && !seen.has(variant.color.name)) seen.set(variant.color.name, variant.color);
  }
  return [...seen.values()];
}

/** Giá trị khác nhau của một tuỳ chọn (storage, ram…) trong các biến thể cùng màu. */
export function optionValues(variants: ProductVariant[], key: string) {
  return [...new Set(variants.map((variant) => variant.options?.[key]).filter((value): value is string => !!value))];
}

/** Tên tuỳ chọn biến thể (ngoài màu) để hiển thị. */
export const OPTION_LABELS: Record<string, string> = {
  storage: "Dung lượng",
  ram: "RAM",
  size: "Kích thước",
  connectivity: "Kết nối",
};

export const optionLabel = (key: string) => OPTION_LABELS[key] ?? key.charAt(0).toUpperCase() + key.slice(1);

/** Câu hỏi phụ (chữ xám) sau tên tuỳ chọn, kiểu trang mua hàng của Apple: "Dung lượng. Bạn cần bao nhiêu dung lượng?" */
const OPTION_PROMPTS: Record<string, string> = {
  storage: "Bạn cần bao nhiêu dung lượng?",
  ram: "Chọn bộ nhớ phù hợp.",
  size: "Chọn kích thước bạn thích.",
  connectivity: "Chọn cách kết nối.",
};

export const optionPrompt = (key: string) => OPTION_PROMPTS[key] ?? "Chọn phiên bản bạn thích.";

/** Mô tả ngắn phiên bản đang chọn, vd "256GB · Đen". */
export function variantSummary(variant?: ProductVariant) {
  if (!variant) return "";
  return [...Object.values(variant.options ?? {}).map(String), variant.color?.name].filter(Boolean).join(" · ");
}

/** Các khoá tuỳ chọn có trong sản phẩm, theo thứ tự xuất hiện. */
export const optionKeys = (product: Product) => [
  ...new Set(product.variants.flatMap((variant) => Object.keys(variant.options ?? {}))),
];

/** Tìm biến thể khớp màu + các tuỳ chọn đã chọn; nếu không khớp hết thì ưu tiên cùng màu. */
export function findVariant(product: Product, color: string, options: Record<string, string>) {
  const sameColor = product.variants.filter((variant) => variant.color?.name === color);
  const exact = sameColor.find((variant) =>
    Object.entries(options).every(([key, value]) => !value || variant.options?.[key] === value),
  );
  return exact ?? sameColor.find((variant) => variant.stock > 0) ?? sameColor[0] ?? product.variants[0];
}

export const discountPercent = (price: number, compareAt?: number) =>
  compareAt && compareAt > price ? Math.round(((compareAt - price) / compareAt) * 100) : 0;
