"use client";

import { useEffect, useRef, useState } from "react";

/** Chiều cao thanh điều hướng của trang (px); thanh so sánh dính ngay bên dưới. */
export const NAV_HEIGHT = 44;

/**
 * Báo đã cuộn qua phần chọn sản phẩm chưa: gắn `sentinelRef` vào phần tử rỗng đặt ngay sau phần đó.
 * `stuck = true` khi phần tử này đã trượt lên khuất dưới thanh điều hướng.
 */
export function useCompareStickyBar() {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setStuck(!entry.isIntersecting && entry.boundingClientRect.top < NAV_HEIGHT),
      { rootMargin: `-${NAV_HEIGHT + 1}px 0px 0px 0px` },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  return { sentinelRef, stuck };
}
