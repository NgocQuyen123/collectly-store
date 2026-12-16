"use client";

import { useMemo } from "react";
import { getCart } from "@/features/cart/api";
import { getProduct } from "@/features/products/api";
import { useApiQuery } from "@/lib/use-api-query";
import type { CheckoutSource } from "../checkout-source";
import type { CheckoutItem } from "../types";

/** Danh sách hàng cần đặt + mã giảm giá đã áp trong giỏ (nếu đặt từ giỏ). */
export function useCheckoutItems(source: CheckoutSource) {
  const cart = useApiQuery(source.kind === "cart" ? "checkout-cart" : null, getCart);
  const productId = source.kind === "buyNow" ? source.item.productId : "";
  const product = useApiQuery(productId ? `checkout-product:${productId}` : null, () => getProduct(productId));

  const items = useMemo<CheckoutItem[]>(() => {
    if (source.kind === "buyNow") return [source.item];
    if (source.kind !== "cart" || !cart.data) return [];
    const wanted = new Set(source.keys);
    return cart.data.items
      .filter((line) => line.available && wanted.has(`${line.productId}:${line.sku}`))
      .map((line) => ({ productId: line.productId, sku: line.sku, quantity: line.quantity }));
  }, [cart.data, source]);

  const ready = source.kind === "buyNow" ? !!product.data : source.kind === "cart" ? !!cart.data : true;
  return {
    items,
    ready,
    error: cart.error ?? product.error,
    cartCoupon: source.kind === "cart" ? (cart.data?.coupon?.code ?? "") : "",
  };
}
