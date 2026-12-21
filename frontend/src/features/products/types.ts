export type VariantImage = {
  url: string;
  alt?: string;
};

export type VariantColor = {
  name: string;
  hex: string;
  images: VariantImage[];
};

export type ProductVariant = {
  sku: string;
  price: number;
  /** Giá gốc; chỉ hiển thị gạch ngang khi lớn hơn `price`. */
  compareAtPrice?: number;
  stock: number;
  options?: Record<string, string>;
  color: VariantColor;
};

export type ProductCategoryPopulated = {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
};

export type ProductBrandPopulated = {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
};

export type ProductSpec = { name: string; value: string };

export type Product = {
  _id: string;
  name: string;
  slug: string;
  categoryId: ProductCategoryPopulated | string;
  brandId?: ProductBrandPopulated | string | null;
  description?: string;
  /** Ảnh bìa riêng (thẻ trang Cửa Hàng). */
  coverImage?: string;
  specs?: ProductSpec[];
  weight?: number;
  length?: number;
  width?: number;
  height?: number;
  ratingAvg?: number;
  ratingCount?: number;
  soldCount?: number;
  viewCount?: number;
  isActive: boolean;
  /** Sản phẩm nổi bật (admin tích trong form sản phẩm). */
  isFeatured?: boolean;
  variants: ProductVariant[];
  createdAt?: string;
  updatedAt?: string;
};

export type Brand = {
  _id: string;
  name: string;
  slug: string;
  logo?: string;
  description?: string;
};

export type ProductPage = { data: Product[]; total: number; page: number; limit: number };

export type ProductSuggestion = {
  _id: string;
  name: string;
  slug: string;
  variants: { price: number; color?: { images?: VariantImage[] } }[];
};

export const PRODUCT_SORTS = [
  { value: "newest", label: "Mới nhất" },
  { value: "bestselling", label: "Bán chạy" },
  { value: "price_asc", label: "Giá thấp đến cao" },
  { value: "price_desc", label: "Giá cao đến thấp" },
  { value: "rating", label: "Đánh giá cao" },
  { value: "relevance", label: "Liên quan nhất" },
] as const;

export type ProductSort = (typeof PRODUCT_SORTS)[number]["value"];

/** Bộ lọc danh mục sản phẩm, đồng bộ với query string của URL. */
export type CatalogFilters = {
  q: string;
  category: string;
  brand: string;
  minPrice: string;
  maxPrice: string;
  minRating: string;
  color: string;
  storage: string;
  ram: string;
  sort: ProductSort | "";
  page: number;
};

export function getVariantLabel(variant: ProductVariant): string {
  const storage = variant.options?.storage;
  return [variant.color?.name, storage].filter(Boolean).join(" · ") || variant.sku;
}
