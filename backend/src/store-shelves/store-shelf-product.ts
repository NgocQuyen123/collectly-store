/** Thông tin rút gọn của một sản phẩm để vẽ thẻ trên kệ (giá thấp nhất/cao nhất, ảnh, màu). */
export type StoreShelfProduct = {
  _id: string;
  name: string;
  slug: string;
  /** Ảnh bìa (thẻ lớn). */
  image?: string;
  /** Ảnh sản phẩm đầu tiên của các màu (thẻ "Mua", thẻ sản phẩm nhỏ). */
  photo?: string;
  minPrice: number;
  maxPrice: number;
  onSale: boolean;
  /** Tạo trong {@link NEW_PRODUCT_DAYS} ngày gần đây → thẻ hiện nhãn "Mới". */
  isNew: boolean;
  colors: { name: string; hex: string }[];
  isActive: boolean;
  createdAt?: Date;
};

/** Dạng tối thiểu của sản phẩm (lean) mà hàm rút gọn cần — không phụ thuộc Mongoose. */
export type ShelfProductSource = {
  _id: { toString(): string };
  name: string;
  slug: string;
  coverImage?: string;
  isActive: boolean;
  createdAt?: Date;
  variants: {
    price: number;
    compareAtPrice?: number;
    color?: { name: string; hex: string; images?: { url: string }[] };
  }[];
};

const MAX_COLORS = 8;
export const NEW_PRODUCT_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Rút gọn sản phẩm thành thẻ kệ: ảnh bìa (không lấy ảnh biến thể thay thế), khoảng giá, các màu không trùng. */
export function toShelfProduct(
  product: ShelfProductSource,
  now = new Date(),
): StoreShelfProduct {
  const variants = product.variants ?? [];
  const prices = variants.map((variant) => variant.price);
  const colors = new Map<string, { name: string; hex: string }>();
  for (const variant of variants) {
    const hex = variant.color?.hex?.toLowerCase();
    if (hex && !colors.has(hex) && colors.size < MAX_COLORS) {
      colors.set(hex, { name: variant.color!.name, hex });
    }
  }
  return {
    _id: product._id.toString(),
    name: product.name,
    slug: product.slug,
    image: product.coverImage || undefined,
    photo: variants.find((variant) => variant.color?.images?.length)?.color
      ?.images?.[0]?.url,
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxPrice: prices.length ? Math.max(...prices) : 0,
    onSale: variants.some(
      (variant) => (variant.compareAtPrice ?? 0) > variant.price,
    ),
    isNew: Boolean(
      product.createdAt &&
      now.getTime() - new Date(product.createdAt).getTime() <
        NEW_PRODUCT_DAYS * DAY_MS,
    ),
    colors: [...colors.values()],
    isActive: product.isActive,
    createdAt: product.createdAt,
  };
}

/** Xếp sản phẩm theo đúng thứ tự `ids` của kệ; bỏ ID không còn sản phẩm (đã xoá/ẩn). */
export function orderShelfProducts(
  ids: { toString(): string }[],
  products: Map<string, StoreShelfProduct>,
) {
  return ids
    .map((id) => products.get(id.toString()))
    .filter((product): product is StoreShelfProduct => Boolean(product));
}
