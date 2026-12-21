import { api } from "@/lib/api";
import type { WishlistItem } from "./types";

export const getWishlist = () => api<WishlistItem[]>("/wishlist");

export const getWishlistIds = () => api<string[]>("/wishlist/ids");

export const toggleWishlist = (productId: string) =>
  api<{ liked: boolean }>(`/wishlist/${productId}`, { method: "POST" });

export const removeFromWishlist = (productId: string) => api<unknown>(`/wishlist/${productId}`, { method: "DELETE" });
