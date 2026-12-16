"use client";

import type { ReactNode } from "react";
import { useCardScroller } from "../hooks/useCardScroller";

/** Dải thẻ cuộn ngang, hai nút mũi tên tròn hiện khi rê chuột (ẩn khi đã tới đầu/cuối). */
export function CardScroller({ label, children }: { label: string; children: ReactNode }) {
  const { attach, canPrev, canNext, prev, next } = useCardScroller();
  return (
    <div className="store-scroller">
      <div className="store-scroller-track" ref={attach} role="region" aria-label={label} tabIndex={0}>
        <div className="store-scroller-platter">{children}</div>
      </div>
      <button
        type="button"
        className="store-paddle store-paddle-prev"
        onClick={prev}
        disabled={!canPrev}
        aria-label="Trước"
      >
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <path d="M21.559 12.062 15.618 18l5.94 5.938a1.125 1.125 0 0 1-1.59 1.59l-6.738-6.733a1.125 1.125 0 0 1 0-1.59l6.738-6.734a1.125 1.125 0 0 1 1.59 1.591z" />
        </svg>
      </button>
      <button
        type="button"
        className="store-paddle store-paddle-next"
        onClick={next}
        disabled={!canNext}
        aria-label="Tiếp"
      >
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <path d="m23.5587 16.916-6.738-6.733a1.126 1.126 0 0 0-1.59 1.592l5.9372 5.938-5.9372 5.938a1.125 1.125 0 0 0 1.59 1.59l6.738-6.733a1.125 1.125 0 0 0 0-1.592z" />
        </svg>
      </button>
    </div>
  );
}
