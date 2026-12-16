import type { Types } from 'mongoose';

type VariantLike = {
  sku: string;
  price: number;
  compareAtPrice?: number;
  stock: number;
  options?: Record<string, unknown>;
  color?: { name?: string; images?: { url: string }[] };
};
type ProductLike = {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  isActive: boolean;
  variants: VariantLike[];
};
type ItemLike = {
  productId: Types.ObjectId;
  sku: string;
  quantity: number;
  priceAtAdd?: number;
};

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
  /** Có thể đặt hàng: sản phẩm đang bán, còn SKU, còn hàng. */
  available: boolean;
  issue?: 'discontinued' | 'out_of_stock' | 'exceeds_stock';
  priceChanged: boolean;
  previousPrice?: number;
};

/** Ghép dòng giỏ với dữ liệu sản phẩm hiện tại, đánh dấu ngừng bán / đổi giá / vượt tồn kho (hàm thuần). */
export function buildCartLines(
  items: ItemLike[],
  products: ProductLike[],
): CartLine[] {
  const byId = new Map(
    products.map((product) => [product._id.toString(), product]),
  );
  return items.map((item) => {
    const product = byId.get(item.productId.toString());
    const variant = product?.variants.find((entry) => entry.sku === item.sku);
    const price = variant?.price ?? item.priceAtAdd ?? 0;
    const stock = variant?.stock ?? 0;
    const issue: CartLine['issue'] =
      !product?.isActive || !variant
        ? 'discontinued'
        : stock <= 0
          ? 'out_of_stock'
          : item.quantity > stock
            ? 'exceeds_stock'
            : undefined;
    return {
      productId: item.productId.toString(),
      sku: item.sku,
      name: product?.name ?? 'Sản phẩm không còn tồn tại',
      slug: product?.slug ?? '',
      image: variant?.color?.images?.[0]?.url,
      color: variant?.color?.name,
      storage:
        typeof variant?.options?.storage === 'string'
          ? variant.options.storage
          : undefined,
      price,
      compareAtPrice: variant?.compareAtPrice,
      quantity: item.quantity,
      stock,
      lineTotal: price * item.quantity,
      available: Boolean(product?.isActive && variant && stock > 0),
      issue,
      priceChanged:
        item.priceAtAdd !== undefined &&
        variant !== undefined &&
        item.priceAtAdd !== variant.price,
      previousPrice: item.priceAtAdd,
    };
  });
}
