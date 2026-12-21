"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { notifyWishlistChanged } from "@/lib/browser-storage";
import { useApiQuery } from "@/lib/use-api-query";
import { useSession } from "@/lib/use-session";
import { getWishlist, removeFromWishlist } from "../api";

/** Danh sách yêu thích (UC12). */
export function useWishlist() {
  const user = useSession();
  const list = useApiQuery(user ? `wishlist:${user.id}` : null, getWishlist);
  const [error, setError] = useState("");

  const remove = async (productId: string) => {
    setError("");
    try {
      await removeFromWishlist(productId);
      list.setData((list.data ?? []).filter((item) => item._id !== productId));
      notifyWishlistChanged();
    } catch (cause) {
      setError(errorText(cause, "Không xoá được sản phẩm."));
    }
  };

  return { items: list.data, loadError: list.error, error, remove };
}
