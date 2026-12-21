export type CartIssue = "discontinued" | "out_of_stock" | "exceeds_stock";

export type CartLine = {
  productId: string;
  sku: string;
  name: string;
  slug: string;
  image?: string;
  color?: string;
  storage?: string;
  price: number;
  compareAtPrice?: number;
  quantity: number;
  stock: number;
  lineTotal: number;
  available: boolean;
  issue?: CartIssue;
  priceChanged: boolean;
  previousPrice?: number;
};

export type CartCoupon = { code: string; discount: number; error?: string };

export type Cart = {
  items: CartLine[];
  itemCount: number;
  subtotal: number;
  coupon: CartCoupon | null;
  discount: number;
  total: number;
  notice?: string;
};

export type CartItemInput = { productId: string; sku: string; quantity: number };
