"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { getProduct } from "../api";
import { defaultVariant, lowestPrice } from "../product-display";
import type { Product } from "../types";

/** Chi tiết sản phẩm: chọn biến thể, số lượng, chuyển sang thanh toán. */
export function useProductDetail(productId: string) {
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSku, setSelectedSku] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getProduct(productId)
      .then((loaded) => {
        if (!active) return;
        setProduct(loaded);
        const initial = defaultVariant(loaded);
        if (initial) setSelectedSku(initial.sku);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Không tải được sản phẩm.");
      });
    return () => {
      active = false;
    };
  }, [productId]);

  const selectedVariant = product
    ? (product.variants.find((variant) => variant.sku === selectedSku) ?? product.variants[0])
    : undefined;
  const maxStock = selectedVariant?.stock ?? 0;

  return {
    product,
    error,
    selectedVariant,
    displayPrice: selectedVariant ? selectedVariant.price : product ? lowestPrice(product) : 0,
    maxStock,
    quantity,
    selectVariant(sku: string) {
      setSelectedSku(sku);
      setQuantity(1);
    },
    decrease: () => setQuantity((value) => Math.max(1, value - 1)),
    increase: () => setQuantity((value) => Math.min(maxStock, value + 1)),
    goToCheckout() {
      if (!product || !selectedVariant || selectedVariant.stock <= 0) return;
      const query = new URLSearchParams({
        productId: product._id,
        sku: selectedVariant.sku,
        quantity: String(Math.min(Math.max(1, quantity), selectedVariant.stock)),
      });
      router.push(`/checkout?${query.toString()}`);
    },
  };
}
