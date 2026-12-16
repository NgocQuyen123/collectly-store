"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { notifyCartChanged } from "@/lib/browser-storage";
import { useApiQuery } from "@/lib/use-api-query";
import { useSession } from "@/lib/use-session";
import { applyCartCoupon, getCart, removeCartCoupon, removeCartItem, updateCartItem } from "../api";
import { lineKey } from "../cart-lines";
import type { Cart, CartLine } from "../types";

/** Giỏ hàng (UC14): đổi số lượng, xoá, chọn dòng để thanh toán, mã giảm giá. */
export function useCart() {
  const user = useSession();
  const cart = useApiQuery(user ? `cart:${user.id}` : null, getCart);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [busyKey, setBusyKey] = useState("");
  const [error, setError] = useState("");

  const run = async (key: string, action: () => Promise<Cart>) => {
    setBusyKey(key);
    setError("");
    try {
      cart.setData(await action());
      notifyCartChanged();
    } catch (cause) {
      setError(errorText(cause));
      cart.reload();
    } finally {
      setBusyKey("");
    }
  };

  const items = cart.data?.items ?? [];
  const selected = items.filter((line) => line.available && !excluded.has(lineKey(line)));

  return {
    loggedIn: !!user,
    cart: cart.data,
    loadError: cart.error,
    error,
    busyKey,
    selected,
    isSelected: (line: CartLine) => line.available && !excluded.has(lineKey(line)),
    toggleLine: (line: CartLine) =>
      setExcluded((current) => {
        const next = new Set(current);
        if (next.has(lineKey(line))) next.delete(lineKey(line));
        else next.add(lineKey(line));
        return next;
      }),
    toggleAll: () =>
      setExcluded(selected.length === items.filter((line) => line.available).length ? new Set(items.map(lineKey)) : new Set()),
    setQuantity: (line: CartLine, quantity: number) =>
      run(lineKey(line), () => updateCartItem({ productId: line.productId, sku: line.sku, quantity })),
    remove: (line: CartLine) => run(lineKey(line), () => removeCartItem({ productId: line.productId, sku: line.sku })),
    applyCoupon: (code: string) => run("coupon", () => applyCartCoupon(code)),
    removeCoupon: () => run("coupon", removeCartCoupon),
  };
}
