export type StockRow = {
  productId: string;
  name: string;
  isActive: boolean;
  sku: string;
  color?: string;
  options?: Record<string, string>;
  price: number;
  stock: number;
  image?: string;
  /** Giá vốn bình quân (VND); chưa có phiếu nhập / chưa nhập tay thì không có. */
  costPrice?: number;
};

export type StockPage = { data: StockRow[]; total: number; page: number; limit: number; threshold: number };

export type InventoryLogType = "import" | "adjust" | "order" | "order_cancel" | "return";

export type InventoryLog = {
  _id: string;
  productId: string;
  productName: string;
  sku: string;
  change: number;
  stockAfter?: number;
  type: InventoryLogType;
  note?: string;
  orderCode?: string;
  /** Mã chứng từ khác: phiếu nhập PN… */
  reference?: string;
  actorName?: string;
  createdAt: string;
};

export type InventoryLogPage = { data: InventoryLog[]; total: number; page: number; limit: number };

export type AdjustInput = { productId: string; sku: string; type: "import" | "adjust"; quantity: number; note: string };

export type SetCostInput = { productId: string; sku: string; costPrice: number };

export const LOG_TYPE_TEXT: Record<InventoryLogType, string> = {
  import: "Nhập hàng",
  adjust: "Điều chỉnh",
  order: "Đặt hàng",
  order_cancel: "Huỷ đơn",
  return: "Hoàn / trả hàng",
};

/** Biên lợi nhuận gộp (%) của một giá bán so với giá vốn; không có giá vốn → undefined. */
export function marginPercent(price: number, costPrice?: number) {
  if (costPrice === undefined || price <= 0) return undefined;
  return Math.round(((price - costPrice) / price) * 1000) / 10;
}
