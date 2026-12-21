/** Lưu dữ liệu không nhạy cảm trong trình duyệt (sản phẩm đã xem…). Token/phiên: dùng auth-storage.ts. */

const RECENT_KEY = "collectly-recently-viewed";
const MAX_RECENT = 12;

export type RecentProduct = { id: string; name: string; image?: string; price: number };

export function getRecentProducts(): RecentProduct[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as RecentProduct[]) : [];
  } catch {
    return [];
  }
}

export function rememberProduct(product: RecentProduct) {
  if (typeof window === "undefined") return;
  const next = [product, ...getRecentProducts().filter((item) => item.id !== product.id)].slice(0, MAX_RECENT);
  localStorage.setItem(RECENT_KEY, JSON.stringify(next));
}

/** Sự kiện báo danh sách đã xem vừa đổi trong tab này (`storage` chỉ bắn ở tab khác). */
export const RECENT_CHANGE_EVENT = "collectly-recent-change";

export function removeRecentProduct(id: string) {
  localStorage.setItem(RECENT_KEY, JSON.stringify(getRecentProducts().filter((item) => item.id !== id)));
  window.dispatchEvent(new Event(RECENT_CHANGE_EVENT));
}

export function clearRecentProducts() {
  localStorage.removeItem(RECENT_KEY);
  window.dispatchEvent(new Event(RECENT_CHANGE_EVENT));
}

/** Sự kiện báo giỏ hàng vừa thay đổi (để icon giỏ hàng cập nhật số lượng). */
export const CART_CHANGE_EVENT = "collectly-cart-change";
export const notifyCartChanged = () => window.dispatchEvent(new Event(CART_CHANGE_EVENT));

/** Sự kiện báo danh sách yêu thích vừa thay đổi (trái tim trên thẻ sản phẩm đồng bộ lại). */
export const WISHLIST_CHANGE_EVENT = "collectly-wishlist-change";
export const notifyWishlistChanged = () => window.dispatchEvent(new Event(WISHLIST_CHANGE_EVENT));
