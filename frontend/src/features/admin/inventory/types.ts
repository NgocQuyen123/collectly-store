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
  actorName?: string;
  createdAt: string;
};

export type InventoryLogPage = { data: InventoryLog[]; total: number; page: number; limit: number };

export type AdjustInput = { productId: string; sku: string; type: "import" | "adjust"; quantity: number; note: string };

export const LOG_TYPE_TEXT: Record<InventoryLogType, string> = {
  import: "Nhập hàng",
  adjust: "Điều chỉnh",
  order: "Đặt hàng",
  order_cancel: "Huỷ đơn",
  return: "Hoàn / trả hàng",
};
