import Link from "next/link";
import type { CSSProperties } from "react";
import type { StoreBuyCard, StoreCard as Card, StoreFeatureCard, StoreInfoCard, StoreProductCard } from "../types";
import { Img } from "@/components/ui/img";

function FeatureCard({ card }: { card: StoreFeatureCard }) {
  const classes = [
    "store-card store-card-feature",
    card.size === "50" ? "store-card-wide" : "",
    card.theme === "dark" ? "store-card-dark" : "",
    card.color ? "store-card-tinted" : "",
    card.eyebrowTone ? `store-eyebrow-${card.eyebrowTone}` : "",
  ];
  const style = { background: card.background, color: card.color } as CSSProperties;
  return (
    <Link className={classes.filter(Boolean).join(" ")} href={card.href} style={style}>
      <Img className="store-card-bg" src={card.image} alt="" />
      <span className="store-card-info">
        {card.eyebrow && <span className="store-card-eyebrow">{card.eyebrow}</span>}
        <span className="store-card-title">{card.title}</span>
        {card.subtitle && <span className="store-card-desc">{card.subtitle}</span>}
      </span>
      {card.expand && (
        <span className="store-card-expand" aria-hidden="true">
          <svg viewBox="0 0 36 36">
            <path d="M23.5 12.5v8.25a1.25 1.25 0 0 1-2.5 0v-5.23l-7.62 7.62a1.25 1.25 0 0 1-1.76-1.77L19.23 13.75H14a1.25 1.25 0 0 1 0-2.5h8.25c.69 0 1.25.56 1.25 1.25z" />
          </svg>
        </span>
      )}
    </Link>
  );
}

function ProductCard({ card }: { card: StoreProductCard }) {
  return (
    <Link
      className={[
        "store-card store-card-product",
        card.fullImage ? "store-card-product-full" : "",
        card.recommend ? "store-card-product-recommend" : "",
      ]
        .filter(Boolean)
        .join(" ")}
      href={card.href}
    >
      <span className="store-product-media">
        <Img src={card.image} alt="" />
      </span>
      {card.swatches && (
        <span className="store-swatches" aria-label={`${card.swatches.length} màu`}>
          {card.swatches.map((swatch, index) => (
            <span
              key={`${index}-${swatch.name}`}
              className="store-swatch"
              style={{ background: swatch.color }}
              title={swatch.name}
            />
          ))}
        </span>
      )}
      <span className="store-product-info">
        <span className="store-product-eyebrow">{card.eyebrow}</span>
        <span className="store-product-title">{card.title}</span>
        <span className="store-product-price">{card.price}</span>
      </span>
      <span className="store-card-arrow" aria-hidden="true">
        <svg viewBox="0 0 36 36">
          <path d="m23.5587 16.916-6.738-6.733a1.126 1.126 0 0 0-1.59 1.592l5.9372 5.938-5.9372 5.938a1.125 1.125 0 0 0 1.59 1.59l6.738-6.733a1.125 1.125 0 0 0 0-1.592z" />
        </svg>
      </span>
    </Link>
  );
}

function InfoCard({ card }: { card: StoreInfoCard }) {
  return (
    <Link
      className="store-card store-card-info-small"
      href={card.href}
      style={{ background: card.background, color: card.color }}
    >
      <svg className="store-info-icon" viewBox={card.icon.viewBox} aria-hidden="true">
        {card.icon.paths.map((path) => (
          <path key={path} d={path} />
        ))}
      </svg>
      <span className="store-info-title">
        {card.highlight && `${card.highlight} `}
        {card.title}
      </span>
    </Link>
  );
}

/**
 * Thẻ "Mua" giống thẻ trang "Mua iPhone" của Apple (400×500): nhãn, tên, ảnh sản phẩm, chấm màu,
 * giá + nút Mua sát đáy; rê chuột thì hiện nút "Tìm hiểu sâu hơn" giữa ảnh.
 */
function BuyCard({ card }: { card: StoreBuyCard }) {
  return (
    <Link className="store-card store-card-buy" href={card.href}>
      <span className="store-buy-eyebrow">{card.eyebrow}</span>
      <span className="store-buy-title">{card.title}</span>
      <span className="store-buy-media">
        <Img src={card.image} alt="" />
      </span>
      <span className="store-buy-swatches" aria-label={`${card.swatches.length} màu`}>
        {card.swatches.map((swatch, index) => (
          <span
            key={`${index}-${swatch.name}`}
            className="store-swatch"
            style={{ background: swatch.color }}
            title={swatch.name}
          />
        ))}
      </span>
      <span className="store-buy-secondary" aria-hidden="true">
        Tìm hiểu sâu hơn
      </span>
      <span className="store-buy-footer">
        <span className="store-buy-price">{card.price}</span>
        <span className="store-buy-button" aria-hidden="true">
          Mua
        </span>
      </span>
    </Link>
  );
}

/** Một thẻ trên kệ Cửa Hàng: thẻ lớn có ảnh nền, thẻ sản phẩm, thẻ "Mua" hoặc thẻ thông tin nhỏ. */
export function StoreCard({ card }: { card: Card }) {
  if (card.kind === "product") return <ProductCard card={card} />;
  if (card.kind === "buy") return <BuyCard card={card} />;
  if (card.kind === "info") return <InfoCard card={card} />;
  return <FeatureCard card={card} />;
}
