export interface ImageItem {
  id: string;
  url: string;
  alt?: string;
  file?: File;
}

export interface VariantFormItem {
  id: string;
  sku: string;
  price: number;
  stock: number;
  options: { key: string; value: string }[];
  color: {
    name: string;
    hex: string;
    images: ImageItem[];
  };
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

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export const formatVND = (value: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(value);

export interface StandardOptionDef {
  key: string;
  label: string;
  presets: string[];
}

export const STANDARD_OPTIONS: StandardOptionDef[] = [
  {
    key: "ram",
    label: "Bộ nhớ RAM",
    presets: ["4GB", "6GB", "8GB", "12GB", "16GB", "18GB", "24GB", "32GB", "36GB", "48GB", "64GB", "96GB", "128GB"],
  },
  {
    key: "storage",
    label: "Dung lượng (Storage / SSD)",
    presets: ["64GB", "128GB", "256GB", "512GB", "1TB", "2TB", "4TB", "8TB"],
  },
  {
    key: "cpu",
    label: "Vi xử lý (Chip / CPU)",
    presets: [
      "Apple M3",
      "Apple M3 Pro",
      "Apple M3 Max",
      "Apple M4",
      "Apple M4 Pro",
      "Apple M4 Max",
      "Apple A18 Pro",
      "Apple A18",
      "Apple A17 Pro",
      "Snapdragon 8 Gen 3",
      "Snapdragon 8 Elite",
      "Intel Core Ultra 7",
      "Intel Core Ultra 9",
    ],
  },
  {
    key: "screen",
    label: "Màn hình (Kích thước / Loại)",
    presets: [
      "6.1 inch OLED",
      "6.3 inch OLED",
      "6.7 inch Super Retina XDR",
      "6.9 inch Super Retina XDR",
      "10.9 inch Liquid Retina",
      "11 inch Ultra Retina XDR",
      "13 inch Ultra Retina XDR",
      "13.6 inch Liquid Retina",
      "14.2 inch Liquid Retina XDR",
      "15.3 inch Liquid Retina",
      "16.2 inch Liquid Retina XDR",
    ],
  },
  {
    key: "connectivity",
    label: "Kết nối mạng / SIM",
    presets: [
      "Wi-Fi",
      "Wi-Fi + 5G",
      "Wi-Fi + Cellular",
      "eSIM",
      "Dual SIM (eSIM + Nano-SIM)",
      "2 Nano-SIM",
    ],
  },
  {
    key: "gpu",
    label: "Card đồ họa (GPU)",
    presets: [
      "8-core GPU",
      "10-core GPU",
      "14-core GPU",
      "16-core GPU",
      "18-core GPU",
      "30-core GPU",
      "40-core GPU",
    ],
  },
];
