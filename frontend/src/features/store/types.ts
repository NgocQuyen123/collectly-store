/** Thẻ lớn 400×500 (hoặc `size: "50"` rộng 480): ảnh phủ kín, chữ ở góc trên. */
export type StoreFeatureCard = {
  kind: "feature";
  id: string;
  size?: "50";
  eyebrow?: string;
  title: string;
  subtitle?: string;
  image: string;
  /** `dark`: ảnh tối ở phần trên nên chữ trắng. */
  theme?: "dark";
  /** Thẻ video ở trang gốc: hiện nút tròn "↗" góc dưới phải. */
  expand?: true;
  eyebrowTone?: "orange" | "gray";
  /** Màu nền/chữ riêng của thẻ theo chủ đề mùa lễ. */
  background?: string;
  color?: string;
  href: string;
};

/** Thẻ sản phẩm 313×500: chấm màu, ảnh sản phẩm, nhãn, tên, giá. */
export type StoreProductCard = {
  kind: "product";
  id: string;
  eyebrow?: string;
  title: string;
  price: string;
  image: string;
  /** Ảnh dựng sẵn phủ nửa trên thẻ thay cho ảnh sản phẩm. */
  fullImage?: boolean;
  /** Bố cục thẻ phụ kiện trang "Mua iPhone" (ảnh sát chấm màu) — dùng cho thẻ sản phẩm thật từ database. */
  recommend?: boolean;
  swatches?: { name: string; color: string }[];
  href: string;
};

/** Thẻ nhỏ 313×240 nền màu, biểu tượng + câu ngắn; hai thẻ xếp chồng một cột. */
export type StoreInfoCard = {
  kind: "info";
  id: string;
  highlight?: string;
  title: string;
  icon: { viewBox: string; paths: string[] };
  background: string;
  color: string;
  href: string;
};

/** Thẻ "Mua" 372×520 kiểu trang Mua iPhone: nhãn, tên lớn ở trên, ảnh giữa, chấm màu, giá + nút "Mua". */
export type StoreBuyCard = {
  kind: "buy";
  id: string;
  eyebrow?: string;
  title: string;
  image: string;
  swatches: { name: string; color: string }[];
  price: string;
  href: string;
};

export type StoreCard = StoreFeatureCard | StoreProductCard | StoreInfoCard | StoreBuyCard;

/** Một kệ cuộn ngang: tiêu đề đậm + phụ đề xám, mỗi cột một thẻ (hoặc nhiều thẻ nhỏ xếp chồng). */
export type StoreShelf = {
  id: string;
  title: string;
  subtitle: string;
  columns: StoreCard[][];
  /** `id` HTML của kệ để menu mục trên trang dẫn tới (`#tat-ca-phien-ban`). */
  anchor?: string;
  /** Tên kệ trên menu mục, vd "Tất cả các phiên bản". */
  navLabel?: string;
};

/** Sản phẩm thật trên kệ do admin chọn (backend đã rút gọn: khoảng giá, ảnh, màu). */
export type ShelfProduct = {
  _id: string;
  name: string;
  slug: string;
  /** Ảnh bìa (thẻ lớn). */
  image?: string;
  /** Ảnh sản phẩm của màu đầu tiên (thẻ "Mua", thẻ sản phẩm nhỏ). */
  photo?: string;
  minPrice: number;
  maxPrice: number;
  onSale: boolean;
  isNew: boolean;
  colors: { name: string; hex: string }[];
  isActive: boolean;
  createdAt?: string;
};

/** Thẻ quảng bá admin tự tạo trên kệ: ảnh phủ kín thẻ lớn, chữ ở góc trên. */
export type ShelfPromoCard = {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  image: string;
  href?: string;
  /** `dark`: phần trên ảnh tối → chữ trắng. */
  theme: "light" | "dark";
  /** Hiện nút tròn ↗ góc dưới phải. */
  showArrow: boolean;
  /** Thẻ rộng 480px thay vì 400px. */
  wide: boolean;
  /** Vị trí trên kệ tính cả sản phẩm, từ 0 (0 = đầu kệ). */
  position: number;
};

/** Loại nội dung của section (khớp `SHELF_SOURCES` của backend). */
/** Kiểu thẻ: thẻ lớn ảnh bìa, thẻ "Mua", thẻ sản phẩm nhỏ. */
export type ShelfCardStyle = "feature" | "buy" | "product";

/**
 * Kệ trả về từ backend: kệ trang Cửa Hàng (lưu trong `store_shelves`, quản lý ở /admin/store-shelves, có `_id`)
 * hoặc section cố định của trang danh mục (tất cả / mới nhất / nổi bật — chỉ có `key`).
 */
export type ProductShelf = {
  _id?: string;
  key: string;
  title: string;
  subtitle?: string;
  /** Tên mục trên menu của trang danh mục. */
  navLabel?: string;
  cardStyle: ShelfCardStyle;
  sortOrder: number;
  isActive: boolean;
  products: ShelfProduct[];
  cards?: ShelfPromoCard[];
};

/**
 * Chèn thẻ quảng bá vào danh sách sản phẩm theo `position` (vị trí trong danh sách gộp).
 * Vị trí vượt quá cuối danh sách thì nối vào cuối. Dùng chung cho trang Cửa Hàng và form admin.
 */
export function placeShelfCards<T>(items: T[], cards: { position: number; item: T }[]): T[] {
  const result = [...items];
  for (const card of [...cards].sort((a, b) => a.position - b.position)) {
    result.splice(Math.min(Math.max(card.position, 0), result.length), 0, card.item);
  }
  return result;
}
