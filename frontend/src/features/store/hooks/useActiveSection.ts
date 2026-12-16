"use client";

import { useEffect, useState } from "react";

/**
 * Mục đang xem trên trang (scrollspy): kệ nào chiếm vùng giữa màn hình thì là mục đang xem.
 * Lần đầu mở trang có `#anchor` trên URL thì cuộn tới kệ đó (kệ được vẽ sau khi tải dữ liệu nên
 * trình duyệt chưa tự cuộn được).
 */
export function useActiveSection(anchors: string[]) {
  const [active, setActive] = useState("");
  const key = anchors.join("|");

  useEffect(() => {
    const ids = key ? key.split("|") : [];
    const elements = ids.map((id) => document.getElementById(id)).filter((element) => element !== null);
    if (!elements.length) return;

    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (hash && ids.includes(hash)) document.getElementById(hash)?.scrollIntoView();

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [key]);

  return active;
}
