"use client";

import { useCallback, useState } from "react";

/** Khoảng cuộn mỗi lần bấm mũi tên: gần bằng chiều rộng vùng nhìn thấy. */
const PAGE_RATIO = 0.8;

/**
 * Kệ cuộn ngang có hai nút mũi tên. Trạng thái nút cập nhật trong sự kiện cuộn / đổi kích thước
 * (không setState trong effect). Trả `attach` để gắn vào phần tử cuộn bằng callback ref.
 */
export function useCardScroller() {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const update = useCallback((element: HTMLDivElement) => {
    const max = element.scrollWidth - element.clientWidth;
    setEdges({ start: element.scrollLeft <= 4, end: element.scrollLeft >= max - 4 });
  }, []);

  const attach = useCallback(
    (element: HTMLDivElement | null) => {
      setNode(element);
      if (!element) return;
      const onScroll = () => update(element);
      const observer = new ResizeObserver(onScroll);
      observer.observe(element);
      element.addEventListener("scroll", onScroll, { passive: true });
      return () => {
        observer.disconnect();
        element.removeEventListener("scroll", onScroll);
      };
    },
    [update],
  );

  const scroll = (direction: 1 | -1) => {
    node?.scrollBy({ left: direction * node.clientWidth * PAGE_RATIO, behavior: "smooth" });
  };

  return {
    attach,
    canPrev: !edges.start,
    canNext: !edges.end,
    prev: () => scroll(-1),
    next: () => scroll(1),
  };
}
