"use client";

import { useEffect } from "react";
import { CART_CHANGE_EVENT } from "@/lib/browser-storage";
import { useApiQuery } from "@/lib/use-api-query";
import { useSession } from "@/lib/use-session";
import { getCart } from "../api";

/** Số sản phẩm trong giỏ cho biểu tượng trên thanh điều hướng; tự cập nhật khi giỏ thay đổi. */
export function useCartCount() {
  const user = useSession();
  const { data, reload } = useApiQuery(user ? `cart-count:${user.id}` : null, getCart);

  useEffect(() => {
    window.addEventListener(CART_CHANGE_EVENT, reload);
    return () => window.removeEventListener(CART_CHANGE_EVENT, reload);
  }, [reload]);

  return user ? (data?.itemCount ?? 0) : 0;
}
