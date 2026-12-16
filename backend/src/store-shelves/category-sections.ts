import type { StoreShelfCardView } from './store-shelf-card';
import type { StoreShelfProduct } from './store-shelf-product';

/** Kiểu thẻ: `feature` thẻ lớn ảnh bìa, `buy` thẻ "Mua", `product` thẻ sản phẩm nhỏ. */
export type CardStyle = 'feature' | 'buy' | 'product';

/** Một section trả về cho trang khách (trang Cửa Hàng hoặc trang danh mục). */
export type StoreSectionView = {
  _id?: string;
  /** Khoá duy nhất trong trang (section của trang danh mục không có `_id`). */
  key: string;
  title: string;
  subtitle?: string;
  /** Tên mục trên menu của trang danh mục. */
  navLabel?: string;
  cardStyle: CardStyle;
  sortOrder: number;
  isActive: boolean;
  products: StoreShelfProduct[];
  cards: StoreShelfCardView[];
};

type CategorySection = {
  key: 'all' | 'newest' | 'featured';
  title: string;
  subtitle: string;
  navLabel: string;
  cardStyle: CardStyle;
  limit: number;
};

/**
 * Các section cố định của trang danh mục `/cua-hang/<slug>` (không cần cấu hình):
 * tất cả sản phẩm → mới nhất → nổi bật (sản phẩm được tích "Sản phẩm nổi bật" trong form sản phẩm).
 */
export const CATEGORY_SECTIONS: CategorySection[] = [
  {
    key: 'all',
    title: 'Mọi phiên bản.',
    subtitle: 'Hãy chọn mẫu bạn thích.',
    navLabel: 'Tất cả các phiên bản',
    cardStyle: 'buy',
    limit: 24,
  },
  {
    key: 'newest',
    title: 'Sản phẩm mới nhất.',
    subtitle: 'Vừa ra mắt, đủ màu.',
    navLabel: 'Sản phẩm mới nhất',
    cardStyle: 'product',
    limit: 10,
  },
  {
    key: 'featured',
    title: 'Sản phẩm nổi bật.',
    subtitle: 'Những lựa chọn được yêu thích nhất.',
    navLabel: 'Sản phẩm nổi bật',
    cardStyle: 'product',
    limit: 12,
  },
];

/** Tập ID danh mục gồm `rootId` và mọi danh mục con cháu. */
export function descendantIds(
  rootId: string,
  categories: {
    _id: { toString(): string };
    parentId?: { toString(): string } | null;
  }[],
) {
  const result = new Set([rootId]);
  for (let added = true; added;) {
    added = false;
    for (const category of categories) {
      const parent = category.parentId ? category.parentId.toString() : null;
      const id = category._id.toString();
      if (parent && result.has(parent) && !result.has(id)) {
        result.add(id);
        added = true;
      }
    }
  }
  return result;
}
