"use client";

import { useSyncExternalStore } from "react";
import { getRecentProducts, RECENT_CHANGE_EVENT, type RecentProduct } from "@/lib/browser-storage";

const EMPTY: RecentProduct[] = [];
let cachedRaw = "";
let cached: RecentProduct[] = EMPTY;

function snapshot() {
  const items = getRecentProducts();
  const raw = JSON.stringify(items);
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = items;
  }
  return cached;
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(RECENT_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(RECENT_CHANGE_EVENT, callback);
  };
}

/** Sản phẩm đã xem gần đây (lưu trong trình duyệt). */
export function useRecentProducts(excludeId?: string) {
  const items = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  return excludeId ? items.filter((item) => item.id !== excludeId) : items;
}
