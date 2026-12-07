import Link from "next/link";
import { money } from "@/lib/format";
import { lowestPrice, productCategoryName } from "../product-display";
import type { Product } from "../types";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <div className="product-visual">
        <span className="product-orbit" />
        <span className="product-glyph">{product.name.slice(0, 1).toUpperCase()}</span>
        <span className="product-tag">COLLECTLY SELECT</span>
      </div>
      <div className="product-info">
        <span className="eyebrow">{productCategoryName(product)}</span>
        <h2>{product.name}</h2>
        <p>{product.description || "Thiết kế tinh tế. Công nghệ vượt trội."}</p>
        <div className="product-bottom">
          <strong>{money.format(lowestPrice(product))}</strong>
          <Link href={`/products/${product._id}`} aria-label={`Xem ${product.name}`}>
            ↗
          </Link>
        </div>
      </div>
    </article>
  );
}
