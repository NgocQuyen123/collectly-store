"use client";

import Link from "next/link";
import { BagIcon } from "@/components/ui/icons";
import { useCartCount } from "./hooks/useCartCount";

/** Biểu tượng giỏ hàng trên thanh điều hướng. */
export function CartButton() {
  const count = useCartCount();
  return (
    <Link className="nav-icon" href="/gio-hang" aria-label={count ? `Giỏ hàng, ${count} sản phẩm` : "Giỏ hàng"}>
      <BagIcon />
      {count > 0 && <span className="nav-badge">{count > 99 ? "99+" : count}</span>}
    </Link>
  );
}
