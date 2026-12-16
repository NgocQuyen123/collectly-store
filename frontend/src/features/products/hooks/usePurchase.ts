"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { addCartItem } from "@/features/cart/api";
import { errorText } from "@/lib/api";
import { getToken } from "@/lib/auth-storage";
import { notifyCartChanged } from "@/lib/browser-storage";
import type { Product, ProductVariant } from "../types";

type Feedback = { type: "success" | "error"; text: string } | null;

/** Thêm vào giỏ (UC13) và "Mua ngay" (chuyển thẳng sang thanh toán, UC15). */
export function usePurchase(product?: Product, variant?: ProductVariant, quantity = 1) {
  const router = useRouter();
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const canBuy = !!product && !!variant && variant.stock > 0;

  const requireLogin = () => {
    if (getToken()) return true;
    router.push(`/dang-nhap?next=${encodeURIComponent(pathname)}`);
    return false;
  };

  const addToCart = async () => {
    if (!product || !variant || !canBuy || !requireLogin()) return;
    setBusy(true);
    setFeedback(null);
    try {
      const cart = await addCartItem({ productId: product._id, sku: variant.sku, quantity });
      notifyCartChanged();
      setFeedback({ type: "success", text: cart.notice ?? "Đã thêm vào giỏ hàng." });
    } catch (cause) {
      setFeedback({ type: "error", text: errorText(cause, "Không thêm được vào giỏ hàng.") });
    } finally {
      setBusy(false);
    }
  };

  const buyNow = () => {
    if (!product || !variant || !canBuy || !requireLogin()) return;
    const query = new URLSearchParams({ productId: product._id, sku: variant.sku, quantity: String(quantity) });
    router.push(`/dat-hang?${query.toString()}`);
  };

  return { busy, feedback, canBuy, addToCart, buyNow };
}
