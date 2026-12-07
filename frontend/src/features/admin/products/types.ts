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
  stock: number;
  options: VariantOption[];
  color: VariantColor;
  isExpanded?: boolean;
}

export interface ProductFormState {
  name: string;
  slug: string;
  categoryId: string;
  description: string;
  isActive: boolean;
  variants: VariantFormItem[];
}

export interface StandardOptionDef {
  key: string;
  label: string;
  presets: string[];
}
