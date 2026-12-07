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
  stock: number;
  options?: Record<string, string>;
  color: VariantColor & string;
  storage?: string;
};

export type ProductCategoryPopulated = {
  _id: string;
  name: string;
  slug: string;
  parentId?: string | null;
};

export type Product = {
  _id: string;
  name: string;
  slug: string;
  categoryId: ProductCategoryPopulated | string;
  description?: string;
  isActive: boolean;
  variants: ProductVariant[];
  createdAt?: string;
  updatedAt?: string;
};

export function getVariantLabel(variant: ProductVariant): string {
  const rawColor: unknown = variant.color;
  const colorName =
    typeof rawColor === "string"
      ? rawColor
      : typeof rawColor === "object" && rawColor !== null && "name" in rawColor
        ? String((rawColor as { name?: unknown }).name ?? "")
        : "";
  const storage =
    variant.storage ??
    (typeof variant.options?.storage === "string"
      ? variant.options.storage
      : undefined);
  return [colorName, storage].filter(Boolean).join(" · ") || variant.sku;
}
