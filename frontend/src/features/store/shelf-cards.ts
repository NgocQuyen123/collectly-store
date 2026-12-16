import {
  placeShelfCards,
  type ProductShelf,
  type ShelfProduct,
  type ShelfPromoCard,
  type StoreBuyCard,
  type StoreCard,
  type StoreFeatureCard,
  type StoreProductCard,
  type StoreShelf,
} from "./types";

const vnd = new Intl.NumberFormat("vi-VN");

/** Giá trên thẻ luôn dạng "Từ 38.999.000đ" (giá thấp nhất trong các phiên bản). */
export function shelfPrice(product: Pick<ShelfProduct, "minPrice">) {
  return `Từ ${vnd.format(product.minPrice)}đ`;
}

const productHref = (product: ShelfProduct) => `/san-pham/${product._id}`;
const swatches = (product: ShelfProduct) => product.colors.map((color) => ({ name: color.name, color: color.hex }));

/**
 * Sản phẩm → thẻ lớn giống kệ mẫu "Sản phẩm mới nhất." (400×500): ảnh bìa phủ kín thẻ,
 * nhãn + tên + giá ở góc trên. Chưa có ảnh bìa thì thẻ nền trắng, không lấy ảnh biến thể thay thế.
 */
export function toFeatureCard(product: ShelfProduct): StoreFeatureCard {
  return {
    kind: "feature",
    id: product._id,
    eyebrow: product.onSale ? "ĐANG GIẢM GIÁ" : product.isNew ? "MỚI" : undefined,
    title: product.name,
    subtitle: shelfPrice(product),
    image: product.image ?? "",
    background: product.image ? undefined : "#fff",
    href: productHref(product),
  };
}

/** Thẻ "Mua" (tên lớn, ảnh sản phẩm giữa, chấm màu, giá + nút Mua) như trang "Mua iPhone". */
export function toBuyCard(product: ShelfProduct): StoreBuyCard {
  return {
    kind: "buy",
    id: product._id,
    eyebrow: product.onSale ? "GIẢM GIÁ" : product.isNew ? "MỚI" : undefined,
    title: product.name,
    image: product.photo ?? product.image ?? "",
    swatches: swatches(product),
    price: shelfPrice(product),
    href: productHref(product),
  };
}

/** Thẻ sản phẩm nhỏ 313×500 kiểu thẻ phụ kiện trang "Mua iPhone" (ảnh, chấm màu, nhãn, tên, giá, nút ›). */
export function toProductCard(product: ShelfProduct): StoreProductCard {
  return {
    kind: "product",
    recommend: true,
    id: product._id,
    eyebrow: product.onSale ? "Giảm giá" : product.isNew ? "Mới" : undefined,
    title: product.name,
    price: shelfPrice(product),
    image: product.photo ?? product.image ?? "",
    swatches: swatches(product),
    href: productHref(product),
  };
}

const CARD_BUILDERS = { feature: toFeatureCard, buy: toBuyCard, product: toProductCard } as const;

/** Thẻ quảng bá admin tạo → thẻ lớn (chữ trắng nếu ảnh tối, nút ↗ nếu bật, rộng 480 nếu chọn). */
function toPromoCard(card: ShelfPromoCard, shelfKey: string, index: number): StoreFeatureCard {
  return {
    kind: "feature",
    id: `${shelfKey}-card-${index}`,
    size: card.wide ? "50" : undefined,
    eyebrow: card.eyebrow,
    title: card.title,
    subtitle: card.subtitle,
    image: card.image,
    theme: card.theme === "dark" ? "dark" : undefined,
    expand: card.showArrow ? true : undefined,
    href: card.href || "/cua-hang",
  };
}

/** Kệ từ backend → kệ hiển thị theo kiểu thẻ của kệ; thẻ quảng bá chèn đúng vị trí. */
export function toStoreShelf(shelf: ProductShelf): StoreShelf {
  const base = { id: shelf.key, title: shelf.title, subtitle: shelf.subtitle ?? "", navLabel: shelf.navLabel };
  const build = CARD_BUILDERS[shelf.cardStyle] ?? toFeatureCard;
  const products = shelf.products.map((product): StoreCard[] => [build(product)]);
  const cards = (shelf.cards ?? []).map((card, index) => ({
    position: card.position,
    item: [toPromoCard(card, shelf.key, index)] as StoreCard[],
  }));
  return { ...base, columns: placeShelfCards(products, cards) };
}

/** "Mọi phiên bản" → "moi-phien-ban" (bỏ dấu, chữ thường, nối gạch ngang). */
export function slugify(text: string) {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Gán `anchor` (id HTML, không trùng) cho từng kệ từ tên trên menu hoặc tiêu đề — dùng cho menu mục. */
export function withAnchors(shelves: StoreShelf[]): StoreShelf[] {
  const used = new Set<string>();
  return shelves.map((shelf) => {
    const label = shelf.navLabel || shelf.title.replace(/\.$/, "");
    const base = slugify(label) || "muc";
    let anchor = base;
    for (let index = 2; used.has(anchor); index += 1) anchor = `${base}-${index}`;
    used.add(anchor);
    return { ...shelf, anchor, navLabel: label };
  });
}

/**
 * Giữ thứ tự và kiểu hiển thị của các kệ mẫu, chỉ thay nội dung: kệ database thứ i thay toàn bộ kệ mẫu thứ i
 * (tiêu đề, phụ đề, thẻ). Kệ mẫu chưa có kệ database giữ nguyên; kệ database dư nối vào cuối trang.
 */
export function mergeShelves(showcase: StoreShelf[], dynamic: StoreShelf[]): StoreShelf[] {
  return [...showcase.map((shelf, index) => dynamic[index] ?? shelf), ...dynamic.slice(showcase.length)];
}
