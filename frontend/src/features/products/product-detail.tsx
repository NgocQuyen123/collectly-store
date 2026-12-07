"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { getProduct } from "./api";
import { getVariantLabel, type Product } from "./types";

const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function ProductDetail() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSku, setSelectedSku] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getProduct(params.id)
      .then((loaded) => {
        if (!active) return;
        setProduct(loaded);
        const firstAvailable =
          loaded.variants.find((variant) => variant.stock > 0) ??
          loaded.variants[0];
        if (firstAvailable) {
          setSelectedSku(firstAvailable.sku);
        }
      })
      .catch((e: Error) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [params.id]);

  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!product) return <LoadingMessage />;

  const selectedVariant =
    product.variants.find((variant) => variant.sku === selectedSku) ??
    product.variants[0];
  const displayPrice = selectedVariant
    ? selectedVariant.price
    : Math.min(...product.variants.map((variant) => variant.price));
  const category =
    typeof product.categoryId === "string"
      ? "Công nghệ"
      : product.categoryId.name;
  const maxStock = selectedVariant?.stock ?? 0;

  function goToCheckout() {
    if (!product || !selectedVariant || selectedVariant.stock <= 0) return;
    const query = new URLSearchParams({
      productId: product._id,
      sku: selectedVariant.sku,
      quantity: String(Math.min(Math.max(1, quantity), selectedVariant.stock)),
    });
    router.push(`/checkout?${query.toString()}`);
  }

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
        <span className="eyebrow">{category}</span>
        <h1>{product.name}</h1>
        <p className="detail-price">{money.format(displayPrice)}</p>
        <p className="detail-description">
          {product.description ||
            "Thiết kế tinh tế và hiệu năng đáng tin cậy, được tuyển chọn bởi Collectly."}
        </p>
        <div className="detail-divider" />
        <span className="eyebrow">CHỌN PHIÊN BẢN</span>
        <div className="variant-list">
          {product.variants.map((variant) => {
            const isSelected = selectedVariant?.sku === variant.sku;
            return (
              <button
                type="button"
                key={variant.sku}
                onClick={() => {
                  setSelectedSku(variant.sku);
                  setQuantity(1);
                }}
                className={`variant-row w-full text-left transition-colors ${
                  isSelected
                    ? "bg-[#edf0e7] px-3"
                    : "hover:bg-[#f1f0ea] px-1"
                }`}
              >
                <span>
                  <strong>{getVariantLabel(variant)}</strong>
                  <small>Mã sản phẩm: {variant.sku}</small>
                </span>
                <span>
                  <strong>{money.format(variant.price)}</strong>
                  <small>
                    {variant.stock > 0
                      ? `Còn ${variant.stock} sản phẩm`
                      : "Tạm hết hàng"}
                  </small>
                </span>
              </button>
            );
          })}
        </div>

        {maxStock > 0 && (
          <div className="mb-4 flex items-center justify-between border-b border-[var(--line)] pb-4 text-xs">
            <span className="font-semibold text-[#5d6259]">Số lượng</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="h-8 w-8 border border-[#dedfd7] bg-white text-sm"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Giảm số lượng"
              >
                −
              </button>
              <span className="w-8 text-center font-semibold">{quantity}</span>
              <button
                type="button"
                className="h-8 w-8 border border-[#dedfd7] bg-white text-sm"
                onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
                aria-label="Tăng số lượng"
              >
                +
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          className="button button-primary button-wide"
          disabled={!selectedVariant || maxStock <= 0}
          onClick={goToCheckout}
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
