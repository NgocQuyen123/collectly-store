export type Supplier = {
  _id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  taxCode?: string;
  note?: string;
  isActive: boolean;
  createdAt?: string;
};

export type SupplierInput = {
  name: string;
  phone: string;
  email: string;
  address: string;
  taxCode: string;
  note: string;
};

export type ReceiptStatus = "processing" | "completed" | "failed";

export const RECEIPT_STATUS_LABELS: Record<ReceiptStatus, string> = {
  processing: "Đang nhập",
  completed: "Đã nhập kho",
  failed: "Lỗi",
};

export type StockReceiptItem = {
  productId: string;
  sku: string;
  name: string;
  variantLabel?: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
};

export type StockReceipt = {
  _id: string;
  code: string;
  supplierId?: string;
  supplierName?: string;
  items: StockReceiptItem[];
  totalQuantity: number;
  totalCost: number;
  note?: string;
  receivedAt: string;
  status: ReceiptStatus;
  failureReason?: string;
  createdByName?: string;
  createdAt: string;
};

export type StockReceiptPage = {
  data: StockReceipt[];
  total: number;
  page: number;
  limit: number;
  /** Tổng tiền / số lượng của các phiếu đã nhập kho khớp bộ lọc. */
  totalCost: number;
  totalQuantity: number;
};

export type ReceiptFilters = { search: string; supplierId: string; from: string; to: string };

export type CreateReceiptInput = {
  supplierId?: string;
  items: { productId: string; sku: string; quantity: number; unitCost: number }[];
  note?: string;
  receivedAt?: string;
};

export const receiptPath = (id: string) => `/admin/stock-receipts/detail?id=${id}`;
