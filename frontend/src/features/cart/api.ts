import { api } from "@/lib/api";
import type { Cart, CartItemInput } from "./types";

export const getCart = () => api<Cart>("/cart");

export const addCartItem = (item: CartItemInput) =>
  api<Cart>("/cart/items", { method: "POST", body: JSON.stringify(item) });

export const updateCartItem = (item: CartItemInput) =>
  api<Cart>("/cart/items", { method: "PATCH", body: JSON.stringify(item) });

export const removeCartItem = (item: Pick<CartItemInput, "productId" | "sku">) =>
  api<Cart>("/cart/items", { method: "DELETE", body: JSON.stringify(item) });

export const applyCartCoupon = (code: string) =>
  api<Cart>("/cart/coupon", { method: "POST", body: JSON.stringify({ code }) });

export const removeCartCoupon = () => api<Cart>("/cart/coupon", { method: "DELETE" });
