"use client";

import type { MouseEvent } from "react";
import { useActiveSection } from "../hooks/useActiveSection";

type Section = { anchor: string; label: string };

/**
 * Menu mục kiểu trang "Mua iPhone" ("Tất cả các phiên bản", "Mới nhất", …): mỗi mục là link `#anchor`
 * tới một kệ trên trang, bấm thì cuộn mượt tới kệ mà không ghi `#anchor` lên URL (giữ URL gọn).
 */
export function StoreSectionNav({ sections }: { sections: Section[] }) {
  const active = useActiveSection(sections.map((section) => section.anchor));
  if (sections.length < 2) return null;

  function jump(event: MouseEvent<HTMLAnchorElement>, anchor: string) {
    const target = document.getElementById(anchor);
    if (!target) return;
    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    // Xoá `#…` còn sót (vd mở từ link cũ) để URL luôn gọn.
    if (window.location.hash) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  }

  return (
    <nav className="store-section-nav" aria-label="Các mục trên trang">
      <ul className="store-section-links">
        {sections.map((section) => (
          <li key={section.anchor}>
            <a
              href={`#${section.anchor}`}
              aria-current={section.anchor === active ? "true" : undefined}
              onClick={(event) => jump(event, section.anchor)}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
