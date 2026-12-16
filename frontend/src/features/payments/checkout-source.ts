import type { CheckoutItem } from "./types";

type ParamsLike = { get(name: string): string | null };

/** Nguồn hàng của trang thanh toán: các dòng đã chọn trong giỏ, hoặc "Mua ngay" một sản phẩm. */
export type CheckoutSource =
  | { kind: "cart"; keys: string[] }
  | { kind: "buyNow"; item: CheckoutItem }
  | { kind: "invalid" };

export function readCheckoutSource(params: ParamsLike): CheckoutSource {
  const productId = params.get("productId");
  const sku = params.get("sku");
  if (productId && sku) {
    const quantity = Math.max(1, Math.min(100, Number(params.get("quantity")) || 1));
    return { kind: "buyNow", item: { productId, sku, quantity } };
  }
  const keys = (params.get("items") ?? "").split(",").filter((key) => key.includes(":"));
  return keys.length ? { kind: "cart", keys } : { kind: "invalid" };
}
