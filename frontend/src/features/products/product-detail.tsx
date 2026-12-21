"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import type { ReactNode } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { Stars } from "@/components/ui/stars";
import { categoryPath } from "@/features/categories/types";
import { money } from "@/lib/format";
import { LikeButton } from "./components/like-button";
import { ProductGallery } from "./components/product-gallery";
import { ProductShelf } from "./components/product-shelf";
import { ProductSpecs } from "./components/product-specs";
import { PurchaseBox } from "./components/purchase-box";
import { RecentlyViewed } from "./components/recently-viewed";
import { VariantPicker } from "./components/variant-picker";
import { useProductDetail } from "./hooks/useProductDetail";
import { usePurchase } from "./hooks/usePurchase";
import { lowestPrice, productBrandName, productCategoryName } from "./product-display";

/**
 * Trang chi tiết sản phẩm (UC11), bố cục kiểu trang "Mua iPhone" của Apple: tiêu đề "Mua …" + giá từ,
 * ảnh bên trái (dính khi cuộn), bên phải chọn màu / phiên bản và hộp mua; bên dưới là thông tin, đánh giá,
 * sản phẩm liên quan trên nền xám. `reviews`: khối đánh giá do feature reviews cung cấp, ghép ở app/.
 */
export function ProductDetail({ reviews }: { reviews?: ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const detail = useProductDetail(id);
  const purchase = usePurchase(detail.product, detail.variant, detail.quantity);
  const { product } = detail;

  if (detail.error)
    return (
      <main className="page-shell section">
        <ErrorMessage>{detail.error}</ErrorMessage>
        <Link className="text-link" href="/cua-hang">
          ← Quay lại cửa hàng
        </Link>
      </main>
    );
  if (!product)
    return (
      <main className="page-shell section">
        <LoadingMessage label="Đang tải sản phẩm…" />
      </main>
    );

  const category = typeof product.categoryId === "object" ? product.categoryId : null;
  const eyebrow = productBrandName(product) || productCategoryName(product);

  return (
    <main className="pdp-page">
      <div className="pdp-shell">
        <nav className="pdp-breadcrumb" aria-label="Breadcrumb">
          <Link href="/cua-hang">Cửa Hàng</Link>
          {category && (
            <>
              <span aria-hidden="true">›</span>
              <Link href={categoryPath(category)}>{category.name}</Link>
            </>
          )}
        </nav>

        <header className="pdp-header">
          <div>
            <p className="pdp-eyebrow">{eyebrow}</p>
            <h1>Mua {product.name}</h1>
            <p className="pdp-from">Từ {money.format(lowestPrice(product))}</p>
          </div>
          <div className="pdp-header-side">
            <a className="pdp-rating" href="#reviews">
              <Stars value={product.ratingAvg ?? 0} />
              {product.ratingCount
                ? `${(product.ratingAvg ?? 0).toFixed(1)} · ${product.ratingCount} đánh giá`
                : "Chưa có đánh giá"}
              {product.soldCount ? ` · Đã bán ${product.soldCount}` : ""}
            </a>
            <LikeButton productId={product._id} className="pdp-like" />
            <Link className="text-link" href={`/so-sanh?san-pham=${product._id}`}>So sánh</Link>
          </div>
        </header>

        <div className="pdp">
          <ProductGallery
            images={detail.images}
            name={product.name}
            active={detail.imageIndex}
            onSelect={detail.selectImage}
          />
          <div className="pdp-info">
            <VariantPicker
              product={product}
              color={detail.color}
              options={detail.options}
              onColor={detail.selectColor}
              onOption={detail.selectOption}
            />
            <PurchaseBox
              productName={product.name}
              variant={detail.variant}
              quantity={detail.quantity}
              stock={detail.stock}
              onQuantity={detail.setQuantity}
              busy={purchase.busy}
              canBuy={purchase.canBuy}
              feedback={purchase.feedback}
              onAddToCart={() => void purchase.addToCart()}
              onBuyNow={purchase.buyNow}
            />
          </div>
        </div>
      </div>

      <div className="pdp-more">
        <div className="pdp-shell">
          <ProductSpecs product={product} />
          <div id="reviews" className="pdp-card pdp-reviews">
            {reviews}
          </div>
          <ProductShelf
            title={
              <>
                Có thể bạn cũng thích. <span className="headline-soft">Cùng danh mục.</span>
              </>
            }
            products={detail.related}
          />
          <RecentlyViewed excludeId={product._id} />
        </div>
      </div>
    </main>
  );
}
