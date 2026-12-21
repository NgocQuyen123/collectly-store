"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useSyncExternalStore } from "react";
import { AUTH_CHANGE_EVENT, getToken } from "@/lib/auth-storage";
import { WISHLIST_CHANGE_EVENT } from "@/lib/browser-storage";
import { getWishlistIds, toggleWishlist } from "@/features/wishlist/api";

const EMPTY = new Set<string>();
let liked: Set<string> = EMPTY;
let loadedFor: string | null = null;
const subscribers = new Set<() => void>();

const emit = () => subscribers.forEach((notify) => notify());

/** Tải lại danh sách ID yêu thích khi đổi tài khoản hoặc có thay đổi từ trang khác. */
async function refresh(force = false) {
  const token = getToken();
  if (!token) {
    loadedFor = null;
    liked = EMPTY;
    emit();
    return;
  }
  if (!force && loadedFor === token) return;
  loadedFor = token;
  try {
    liked = new Set(await getWishlistIds());
  } catch {
    liked = EMPTY;
  }
  emit();
}

const onAuthChange = () => void refresh();
const onWishlistChange = () => void refresh(true);

function subscribe(callback: () => void) {
  subscribers.add(callback);
  if (subscribers.size === 1) {
    window.addEventListener(AUTH_CHANGE_EVENT, onAuthChange);
    window.addEventListener(WISHLIST_CHANGE_EVENT, onWishlistChange);
  }
  void refresh();
  return () => {
    subscribers.delete(callback);
    if (subscribers.size === 0) {
      window.removeEventListener(AUTH_CHANGE_EVENT, onAuthChange);
      window.removeEventListener(WISHLIST_CHANGE_EVENT, onWishlistChange);
    }
  };
}

/** Sản phẩm yêu thích của người dùng (UC12) — một kho dùng chung cho mọi trái tim trên trang. */
export function useLikedProducts() {
  const ids = useSyncExternalStore(
    subscribe,
    () => liked,
    () => EMPTY,
  );
  const router = useRouter();
  const pathname = usePathname();

  const toggle = useCallback(
    async (productId: string) => {
      if (!getToken()) {
        router.push(`/dang-nhap?next=${encodeURIComponent(pathname)}`);
        return;
      }
      const next = new Set(liked);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      liked = next;
      emit();
      try {
        const result = await toggleWishlist(productId);
        const confirmed = new Set(liked);
        if (result.liked) confirmed.add(productId);
        else confirmed.delete(productId);
        liked = confirmed;
      } catch {
        await refresh(true);
      }
      emit();
    },
    [pathname, router],
  );

  return { isLiked: (productId: string) => ids.has(productId), toggle };
}
