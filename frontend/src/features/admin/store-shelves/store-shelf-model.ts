import type { Product } from "@/features/products/types";
import { placeShelfCards, type ProductShelf, type ShelfProduct, type ShelfPromoCard } from "@/features/store/types";
import { money } from "@/lib/format";
import type { StoreShelfInput } from "./api";

/** Khớp giới hạn `MAX_SHELF_PRODUCTS` / `MAX_SHELF_CARDS` của backend. */
export const MAX_SHELF_PRODUCTS = 24;
export const MAX_SHELF_CARDS = 12;

const LINK_PATTERN = /^$|^\/\S*$|^https?:\/\/\S+$/;

/** Sản phẩm đã chọn trên kệ, đủ để hiện trong danh sách chọn. */
export type PickedProduct = { _id: string; name: string; image?: string; price: string; isActive: boolean };

/** Thẻ quảng bá đang soạn (chưa có vị trí — vị trí là chỗ của thẻ trong danh sách nội dung kệ). */
export type CardDraft = Omit<ShelfPromoCard, "position" | "eyebrow" | "subtitle" | "href"> & {
  eyebrow: string;
  subtitle: string;
  href: string;
};

/** Một ô trên kệ theo đúng thứ tự hiển thị: sản phẩm hoặc thẻ quảng bá. */
export type ShelfItem =
  { kind: "product"; key: string; product: PickedProduct } | { kind: "card"; key: string; card: CardDraft };

export type ShelfForm = {
  title: string;
  subtitle: string;
  isActive: boolean;
  /** Nội dung kệ: sản phẩm + thẻ quảng bá theo thứ tự hiển thị. */
  items: ShelfItem[];
};

let cardKeySeed = 0;
/** Khoá React cho thẻ mới (thẻ không có ID riêng trong database). */
export const newCardKey = () => `card-${++cardKeySeed}`;

export const emptyCardDraft = (): CardDraft => ({
  eyebrow: "",
  title: "",
  subtitle: "",
  image: "",
  href: "",
  theme: "light",
  showArrow: false,
  wide: false,
});

function priceText(min: number, max: number) {
  return max > min ? `Từ ${money.format(min)}` : money.format(min);
}

export function fromShelfProduct(product: ShelfProduct): PickedProduct {
  return {
    _id: product._id,
    name: product.name,
    image: product.image,
    price: priceText(product.minPrice, product.maxPrice),
    isActive: product.isActive,
  };
}

/** Sản phẩm từ ô tìm kiếm admin → mục đã chọn. */
export function fromProduct(product: Product): PickedProduct {
  const prices = product.variants.map((variant) => variant.price);
  return {
    _id: product._id,
    name: product.name,
    image: product.coverImage,
    price: prices.length ? priceText(Math.min(...prices), Math.max(...prices)) : "—",
    isActive: product.isActive,
  };
}

export const productItem = (product: PickedProduct): ShelfItem => ({
  kind: "product",
  key: `product-${product._id}`,
  product,
});

function cardToDraft(card: ShelfPromoCard): CardDraft {
  return {
    eyebrow: card.eyebrow ?? "",
    title: card.title,
    subtitle: card.subtitle ?? "",
    image: card.image,
    href: card.href ?? "",
    theme: card.theme,
    showArrow: card.showArrow,
    wide: card.wide,
  };
}

export function shelfToForm(shelf: ProductShelf | null): ShelfForm {
  const products = (shelf?.products ?? []).map((product) => productItem(fromShelfProduct(product)));
  const cards = (shelf?.cards ?? []).map((card) => ({
    position: card.position,
    item: { kind: "card", key: newCardKey(), card: cardToDraft(card) } satisfies ShelfItem,
  }));
  return {
    title: shelf?.title ?? "",
    subtitle: shelf?.subtitle ?? "",
    isActive: shelf?.isActive ?? true,
    items: placeShelfCards(products, cards),
  };
}

export const countProducts = (items: ShelfItem[]) => items.filter((item) => item.kind === "product").length;
export const countCards = (items: ShelfItem[]) => items.filter((item) => item.kind === "card").length;

export function validateCard(card: CardDraft): string | null {
  if (!card.title.trim()) return "Vui lòng nhập tiêu đề thẻ.";
  if (!card.image) return "Vui lòng tải ảnh cho thẻ.";
  if (!LINK_PATTERN.test(card.href.trim())) return "Liên kết phải bắt đầu bằng / hoặc http(s)://";
  return null;
}

export function validateShelf(form: ShelfForm): string | null {
  if (!form.title.trim()) return "Vui lòng nhập tiêu đề kệ.";
  if (!form.items.length) return "Kệ cần ít nhất một sản phẩm hoặc một thẻ quảng bá.";
  if (countProducts(form.items) > MAX_SHELF_PRODUCTS) return `Mỗi kệ tối đa ${MAX_SHELF_PRODUCTS} sản phẩm.`;
  if (countCards(form.items) > MAX_SHELF_CARDS) return `Mỗi kệ tối đa ${MAX_SHELF_CARDS} thẻ quảng bá.`;
  for (const item of form.items) {
    if (item.kind !== "card") continue;
    const problem = validateCard(item.card);
    if (problem) return `Thẻ “${item.card.title || "chưa đặt tên"}”: ${problem}`;
  }
  return null;
}

/** Form → payload: sản phẩm giữ thứ tự, thẻ lưu vị trí = chỗ của nó trong danh sách nội dung. */
export function formToShelfInput(form: ShelfForm): StoreShelfInput {
  const productIds: string[] = [];
  const cards: ShelfPromoCard[] = [];
  form.items.forEach((item, position) => {
    if (item.kind === "product") {
      productIds.push(item.product._id);
      return;
    }
    const { card } = item;
    cards.push({
      ...card,
      eyebrow: card.eyebrow.trim() || undefined,
      title: card.title.trim(),
      subtitle: card.subtitle.trim() || undefined,
      href: card.href.trim() || undefined,
      position,
    });
  });
  return {
    title: form.title.trim(),
    subtitle: form.subtitle.trim() || undefined,
    productIds,
    cards,
    isActive: form.isActive,
  };
}

/** Đổi chỗ phần tử `index` lên (`-1`) hoặc xuống (`+1`); ra ngoài biên thì giữ nguyên. */
export function moveItem<T>(list: T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Đặt phần tử có `key` vào vị trí `position` (từ 0, kẹp trong biên danh sách). */
export function placeItem(items: ShelfItem[], item: ShelfItem, position: number): ShelfItem[] {
  const rest = items.filter((current) => current.key !== item.key);
  const index = Math.min(Math.max(Math.round(position) || 0, 0), rest.length);
  return [...rest.slice(0, index), item, ...rest.slice(index)];
}
