"use client";

import { useEffect, useState, type TransitionEvent } from "react";

const SLIDE_MS = 5000;

/**
 * Băng chuyền vòng lặp tự chạy. Băng được dựng thành [bản sao slide cuối, ...slide, bản sao slide đầu]
 * nên slide đầu luôn có slide trước hé ra bên trái. `position` chạy 0..count; khi trượt tới bản sao slide đầu
 * (position = count) thì sau khi chuyển động xong nhảy tức thì về slide đầu thật — người xem thấy vòng lặp liền mạch.
 */
export function useGallery(count: number) {
  const [position, setPosition] = useState(0);
  const [animated, setAnimated] = useState(true);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || count < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      setAnimated(true);
      setPosition((value) => (value % count) + 1);
    }, SLIDE_MS);
    return () => window.clearInterval(timer);
  }, [playing, count]);

  return {
    /** Vị trí trên băng (đã tính bản sao đứng đầu). */
    trackIndex: position + 1,
    /** Slide thật đang hiện. */
    index: count ? position % count : 0,
    animated,
    playing,
    goTo: (target: number) => {
      setAnimated(true);
      setPosition(target);
      setPlaying(false);
    },
    toggle: () => setPlaying((value) => !value),
    onTransitionEnd: (event: TransitionEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
      if (position >= count) {
        setAnimated(false);
        setPosition(0);
      }
    },
  };
}
