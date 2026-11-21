export type ProductVariant = {
  sku: string;
  color?: string;
  storage?: string;
  price: number;
  stock: number;
};

export type Product = {
  _id: string;
  name: string;
  slug: string;
  categoryId: { _id: string; name: string; slug: string } | string;
  description?: string;
  images: unknown[];
  variants: ProductVariant[];
};
