import type { CartLine } from "./types";

export const lineKey = (line: Pick<CartLine, "productId" | "sku">) => `${line.productId}:${line.sku}`;

export const ISSUE_TEXT: Record<NonNullable<CartLine["issue"]>, string> = {
  discontinued: "Sản phẩm đã ngừng bán",
  out_of_stock: "Phiên bản này đã hết hàng",
  exceeds_stock: "Vượt quá số lượng còn trong kho",
};

/** Chuỗi `productId:sku,…` gửi sang trang thanh toán để chỉ đặt các dòng đã chọn. */
export const checkoutHref = (lines: CartLine[]) => `/dat-hang?items=${encodeURIComponent(lines.map(lineKey).join(","))}`;
