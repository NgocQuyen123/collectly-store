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
