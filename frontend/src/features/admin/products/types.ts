/** Kiểu dữ liệu của form sản phẩm admin (trạng thái phía client, chưa phải payload gửi backend). */

export interface ImageItem {
  id: string;
  url: string;
  alt?: string;
  /** Có `file` nghĩa là ảnh mới chọn từ máy (URL blob), chưa upload. */
  file?: File;
}

export interface VariantOption {
  key: string;
  value: string;
}

export interface VariantColor {
  name: string;
  hex: string;
  images: ImageItem[];
}

export interface VariantFormItem {
  id: string;
  sku: string;
  price: number;
  /** Giá gốc (gạch ngang); 0 = không hiển thị. */
  compareAtPrice: number;
  stock: number;
  options: VariantOption[];
  color: VariantColor;
  isExpanded?: boolean;
}

export interface ProductFormState {
  name: string;
  slug: string;
  categoryId: string;
  brandId: string;
  description: string;
  /** Ảnh bìa riêng của sản phẩm; `null` = chưa có. Có `file` = ảnh mới chọn, chưa upload. */
  coverImage: ImageItem | null;
  isActive: boolean;
  /** Hiện ở section "Sản phẩm nổi bật" của trang danh mục. */
  isFeatured: boolean;
  /** Gram / cm — dùng tính phí vận chuyển. */
  weight: number;
  length: number;
  width: number;
  height: number;
  specs: SpecRow[];
  variants: VariantFormItem[];
}

export interface SpecRow {
  id: string;
  name: string;
  value: string;
}

export interface StandardOptionDef {
  key: string;
  label: string;
  presets: string[];
}

/* ---------- Danh sách sản phẩm (GET /admin/products/page) ---------- */

/** Một dòng trong danh sách: đã tóm tắt giá / tồn kho của các phiên bản. */
export type AdminProductRow = {
  _id: string;
  name: string;
  slug: string;
  image?: string;
  category?: string;
  brand?: string;
  isActive: boolean;
  isFeatured?: boolean;
  soldCount?: number;
  createdAt?: string;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  variantCount: number;
  outOfStock: boolean;
  /** Số phiên bản còn hàng nhưng ≤ ngưỡng sắp hết. */
  lowStockVariants: number;
};

export type ProductTab = "" | "active" | "hidden" | "out" | "low";

export const PRODUCT_SORTS = {
  newest: "Mới nhất",
  oldest: "Cũ nhất",
  name: "Tên A → Z",
  price_asc: "Giá thấp → cao",
  price_desc: "Giá cao → thấp",
  stock_asc: "Tồn kho ít nhất",
  bestselling: "Bán chạy nhất",
} as const;

export type ProductSort = keyof typeof PRODUCT_SORTS;

export type AdminProductFilters = {
  search: string;
  tab: ProductTab;
  categoryId: string;
  brandId: string;
  featured: "" | "true";
  sort: ProductSort;
};

export type ProductCounts = { all: number; active: number; hidden: number; out: number; low: number };

export type AdminProductPage = {
  data: AdminProductRow[];
  total: number;
  page: number;
  limit: number;
  /** Ngưỡng "sắp hết hàng" trong Cài đặt chung. */
  threshold: number;
  counts: ProductCounts;
};

export type BulkProductAction = "show" | "hide" | "feature" | "unfeature" | "category" | "price";

export type BulkProductInput = { ids: string[]; action: BulkProductAction; categoryId?: string; percent?: number };

export type BulkDeleteResult = { deleted: number; hidden: number; failed: { id: string; message: string }[] };

export type ProductImportResult = {
  total: number;
  updated: number;
  unchanged: number;
  failed: number;
  errors: { row: number; sku?: string; message: string }[];
};
