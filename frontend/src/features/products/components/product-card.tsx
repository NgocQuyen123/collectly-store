import Link from "next/link";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import {
  discountPercent,
  inStock,
  lowestCompareAt,
  lowestPrice,
  productColors,
  productImage,
} from "../product-display";
import type { Product } from "../types";
import { LikeButton } from "./like-button";

const NEW_DAYS = 30;

function isNew(product: Product) {
  if (!product.createdAt) return false;
  return Date.now() - new Date(product.createdAt).getTime() < NEW_DAYS * 24 * 60 * 60 * 1000;
}

/** Thẻ sản phẩm kiểu Apple Store: ảnh lớn, chấm màu, giá "Từ …". */
export function ProductCard({ product }: { product: Product }) {
  const href = `/san-pham/${product._id}`;
  const image = productImage(product);
  const price = lowestPrice(product);
  const compareAt = lowestCompareAt(product);
  const discount = discountPercent(price, compareAt);
  const colors = productColors(product);
  const available = inStock(product);
  return (
    <article className="tile">
      <div className="tile-heart">
        <LikeButton productId={product._id} />
      </div>
      <Link className="tile-media" href={href} aria-label={product.name}>
        {image ? (
          <Img src={image} alt={product.name} />
        ) : (
          <span className="tile-placeholder">{product.name.charAt(0)}</span>
        )}
      </Link>
      <div className="tile-body">
        <div className="row">
          {isNew(product) && <span className="badge badge-new">Mới</span>}
          {discount > 0 && <span className="badge badge-red">-{discount}%</span>}
          {!available && <span className="badge">Hết hàng</span>}
        </div>
        <div className="tile-colors" aria-label={`${colors.length} màu`}>
          {colors.slice(0, 6).map((color) => (
            <span key={color.name} title={color.name} style={{ background: color.hex }} />
          ))}
        </div>
        <h3 className="tile-name">
          <Link href={href}>{product.name}</Link>
        </h3>
        <p className="tile-price">
          {product.variants.length > 1 ? "Từ " : ""}
          {money.format(price)}
          {compareAt && <del>{money.format(compareAt)}</del>}
        </p>
        <Link className="text-link small" href={`/so-sanh?san-pham=${product._id}`}>So sánh</Link>
        <p className="tile-meta">
          <span>
            {product.ratingCount ? `★ ${(product.ratingAvg ?? 0).toFixed(1)} (${product.ratingCount})` : "Chưa có đánh giá"}
          </span>
          {product.soldCount ? <span>Đã bán {product.soldCount}</span> : null}
        </p>
      </div>
    </article>
  );
}
