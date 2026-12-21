"use client";

import Link from "next/link";
import type { CSSProperties, MouseEvent } from "react";
import { useGallery } from "../hooks/useGallery";
import type { GallerySlide } from "../types";

/** Số chấm hiện cùng lúc; nhiều slide hơn thì dải chấm trượt theo slide đang xem. */
const VISIBLE_DOTS = 7;

/** Chấm đầu tiên của cửa sổ chấm: giữ chấm đang chọn ở vị trí thứ 2–3, không vượt hai đầu. */
function firstVisibleDot(index: number, count: number) {
  if (count <= VISIBLE_DOTS) return 0;
  return Math.min(Math.max(index - 3, 0), count - VISIBLE_DOTS);
}

/**
 * Băng chuyền cuối trang chủ: slide giữa nổi bật, hai bên hé slide trước/sau (kể cả lúc mới vào),
 * vòng lặp liền mạch, chấm chọn + nút tạm dừng. Bấm slide bên cạnh thì trượt tới slide đó.
 */
export function HomeGallery({ slides }: { slides: GallerySlide[] }) {
  const gallery = useGallery(slides.length);
  if (slides.length < 2) return null;

  const count = slides.length;
  // [bản sao slide cuối, ...slides, bản sao slide đầu] — xem useGallery.
  const track = [slides[count - 1], ...slides, slides[0]];
  const start = firstVisibleDot(gallery.index, count);
  const end = Math.min(start + VISIBLE_DOTS, count);

  return (
    <section className="home-gallery" aria-roledescription="carousel" aria-label="Nội dung nổi bật">
      <div className="home-gallery-viewport">
        <ul
          className={`home-gallery-track${gallery.animated ? "" : " is-instant"}`}
          style={{ "--gallery-index": gallery.trackIndex } as CSSProperties}
          onTransitionEnd={gallery.onTransitionEnd}
        >
          {track.map((slide, trackIndex) => {
            const real = (trackIndex - 1 + count) % count;
            const active = trackIndex === gallery.trackIndex;
            const clone = trackIndex === 0 || trackIndex === count + 1;
            const select = (event: MouseEvent) => {
              if (active) return;
              event.preventDefault();
              gallery.goTo(real);
            };
            return (
              <li
                key={clone ? `${slide.id}-clone-${trackIndex}` : slide.id}
                className={`home-gallery-slide${active ? " is-active" : ""}`}
                aria-roledescription={clone ? undefined : "slide"}
                aria-label={clone ? undefined : `${real + 1} / ${count}`}
                aria-hidden={!active}
              >
                <Link
                  className="home-gallery-link"
                  href={slide.href}
                  tabIndex={active ? 0 : -1}
                  onClick={select}
                  aria-label={`${slide.ctaLabel}, ${slide.title} - ${slide.genre} - ${slide.tagline}`}
                >
                  <picture className="home-gallery-media">
                    <source media="(max-width: 734px)" srcSet={slide.mobileImage} />
                    <img src={slide.image} alt="" loading={trackIndex <= 2 ? "eager" : "lazy"} />
                  </picture>
                  <span className="home-gallery-caption">
                    <span className="pill pill-light">{slide.ctaLabel}</span>
                    <span className="home-gallery-text">
                      <strong>{slide.genre}</strong> • {slide.tagline}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
      <div className="home-gallery-controls">
        <div className="home-gallery-dots" style={{ "--dot-start": start } as CSSProperties}>
          <div className="home-gallery-dots-track">
            {slides.map((slide, position) => {
              const visible = position >= start && position < end;
              // Chấm ở mép cửa sổ thu nhỏ khi phía đó còn slide bị ẩn.
              const edge = (position === start && start > 0) || (position === end - 1 && end < count);
              return (
                <button
                  key={slide.id}
                  type="button"
                  className={`${position === gallery.index ? "active" : ""}${edge ? " edge" : ""}`}
                  aria-label={`Xem slide ${position + 1}: ${slide.title}`}
                  aria-current={position === gallery.index}
                  tabIndex={visible ? 0 : -1}
                  onClick={() => gallery.goTo(position)}
                />
              );
            })}
          </div>
        </div>
        <button
          type="button"
          className="home-gallery-play"
          onClick={gallery.toggle}
          aria-label={gallery.playing ? "Tạm dừng" : "Phát"}
        >
          {gallery.playing ? (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <rect x="4.5" y="3.5" width="2.5" height="9" rx="1" />
              <rect x="9" y="3.5" width="2.5" height="9" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 3.5v9l7-4.5z" />
            </svg>
          )}
        </button>
      </div>
    </section>
  );
}
