"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { money } from "@/lib/format";
import { QuantityStepper } from "./components/quantity-stepper";
import { VariantPicker } from "./components/variant-picker";
import { useProductDetail } from "./hooks/useProductDetail";
import { productCategoryName } from "./product-display";

/** Trang chi tiết sản phẩm: chọn phiên bản, số lượng rồi sang thanh toán. */
export function ProductDetail() {
  const params = useParams<{ id: string }>();
  const detail = useProductDetail(params.id);
  const { product, selectedVariant, maxStock } = detail;

  if (detail.error) return <ErrorMessage>{detail.error}</ErrorMessage>;
  if (!product) return <LoadingMessage />;

  return (
    <div className="detail-layout">
      <div className="detail-art">
        <span className="detail-orbit" />
        <span>{product.name.slice(0, 1).toUpperCase()}</span>
      </div>
      <div className="detail-copy">
        <Link className="back-link" href="/products">
          ← Tất cả sản phẩm
        </Link>
        <span className="eyebrow">{productCategoryName(product)}</span>
        <h1>{product.name}</h1>
        <p className="detail-price">{money.format(detail.displayPrice)}</p>
        <p className="detail-description">
          {product.description || "Thiết kế tinh tế và hiệu năng đáng tin cậy, được tuyển chọn bởi Collectly."}
        </p>
        <div className="detail-divider" />
        <span className="eyebrow">CHỌN PHIÊN BẢN</span>
        <VariantPicker variants={product.variants} selectedSku={selectedVariant?.sku} onSelect={detail.selectVariant} />

        {maxStock > 0 && (
          <QuantityStepper quantity={detail.quantity} onDecrease={detail.decrease} onIncrease={detail.increase} />
        )}

        <button
          type="button"
          className="button button-primary button-wide"
          disabled={!selectedVariant || maxStock <= 0}
          onClick={detail.goToCheckout}
        >
          {maxStock > 0 ? "Thanh toán ngay →" : "Tạm hết hàng"}
        </button>
        <p className="muted detail-note">
          Chọn địa chỉ, dịch vụ giao hàng ViettelPost và phương thức thanh toán ở bước tiếp theo.
        </p>
      </div>
    </div>
  );
}
