import Link from "next/link";
import type { HomeTile as Tile } from "../types";

/**
 * Ô giới thiệu kiểu trang chủ hãng công nghệ: tiêu đề lớn, phụ đề, hai nút bo tròn
 * ("Tìm hiểu thêm" viền, "Mua" nền xanh) và ảnh lớn. `size="grid"` dùng cho lưới 2 cột.
 */
export function HomeTile({ tile, size = "hero", priority = false }: { tile: Tile; size?: "hero" | "grid"; priority?: boolean }) {
  const Heading = size === "hero" ? "h2" : "h3";
  const position = tile.copyPosition ? ` home-tile-copy-${tile.copyPosition}` : "";
  return (
    <section
      className={`home-tile home-tile-${size} home-tile-${tile.theme} home-tile-${tile.fit}${position}`}
      aria-label={tile.title}
    >
      <div className="home-tile-copy">
        <Heading className="home-tile-title">{tile.title}</Heading>
        {tile.subtitle && <p className="home-tile-subtitle">{tile.subtitle}</p>}
        <div className="home-tile-ctas">
          {tile.learnHref && (
            <Link className="pill pill-outline" href={tile.learnHref} aria-label={`Tìm hiểu thêm về ${tile.title}`}>
              Tìm hiểu thêm
            </Link>
          )}
          {tile.buyHref && (
            <Link className="pill pill-primary" href={tile.buyHref} aria-label={`${tile.buyLabel} ${tile.title}`}>
              {tile.buyLabel}
            </Link>
          )}
        </div>
      </div>
      {tile.image && (
        <picture className="home-tile-media">
          {tile.mobileImage && <source media="(max-width: 734px)" srcSet={tile.mobileImage} />}
          {tile.tallImage && <source media="(min-width: 1069px) and (min-height: 776px)" srcSet={tile.tallImage} />}
          {/* Ảnh banner/sản phẩm do admin tải lên Cloudinary, kích thước tuỳ ý nên dùng <img> thường. */}
          <img src={tile.image} alt="" loading={priority ? "eager" : "lazy"} />
        </picture>
      )}
    </section>
  );
}
