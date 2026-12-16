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
