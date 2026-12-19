import type { StockRow } from "../inventory/types";
import { variantLabel } from "../hooks/useVariantSearch";
import type { CreateReceiptInput } from "./types";

/** Một dòng đang nhập trên phiếu: số lượng / giá nhập giữ dạng chuỗi để gõ thoải mái. */
export type ReceiptLineDraft = {
  productId: string;
  sku: string;
  name: string;
  variantLabel: string;
  stock: number;
  costPrice?: number;
  quantity: string;
  unitCost: string;
};

const MAX_LINES = 200;

/** Thêm một phiên bản vào phiếu; đã có thì cộng thêm 1. Giá nhập mặc định = giá vốn hiện tại. */
export function addReceiptLine(lines: ReceiptLineDraft[], row: StockRow): ReceiptLineDraft[] {
  const existing = lines.find((line) => line.sku === row.sku);
  if (existing)
    return lines.map((line) =>
      line.sku === row.sku ? { ...line, quantity: String((Number(line.quantity) || 0) + 1) } : line,
    );
  if (lines.length >= MAX_LINES) return lines;
  return [
    ...lines,
    {
      productId: row.productId,
      sku: row.sku,
      name: row.name,
      variantLabel: variantLabel(row),
      stock: row.stock,
      costPrice: row.costPrice,
      quantity: "1",
      unitCost: row.costPrice === undefined ? "" : String(row.costPrice),
    },
  ];
}

const isQuantity = (value: number) => Number.isInteger(value) && value >= 1 && value <= 100_000;
const isMoney = (value: string) => value.trim() !== "" && Number.isSafeInteger(Number(value)) && Number(value) >= 0;

export const lineTotal = (line: ReceiptLineDraft) =>
  isQuantity(Number(line.quantity)) && isMoney(line.unitCost) ? Number(line.quantity) * Number(line.unitCost) : 0;

export function receiptTotals(lines: ReceiptLineDraft[]) {
  return lines.reduce(
    (sum, line) => ({
      quantity: sum.quantity + (isQuantity(Number(line.quantity)) ? Number(line.quantity) : 0),
      cost: sum.cost + lineTotal(line),
    }),
    { quantity: 0, cost: 0 },
  );
}

/** Kiểm tra trước khi gửi; trả về danh sách dòng đúng định dạng backend hoặc lỗi đầu tiên. */
export function validateReceiptLines(lines: ReceiptLineDraft[]): {
  items?: CreateReceiptInput["items"];
  error?: string;
} {
  if (!lines.length) return { error: "Phiếu nhập cần ít nhất 1 dòng hàng." };
  for (const line of lines) {
    if (!isQuantity(Number(line.quantity)))
      return { error: `${line.sku}: số lượng nhập phải là số nguyên từ 1 đến 100.000.` };
    if (!isMoney(line.unitCost)) return { error: `${line.sku}: giá nhập phải là số nguyên không âm (VND).` };
  }
  return {
    items: lines.map((line) => ({
      productId: line.productId,
      sku: line.sku,
      quantity: Number(line.quantity),
      unitCost: Number(line.unitCost),
    })),
  };
}

/** Giá vốn bình quân dự kiến sau khi nhập dòng này (giống cách backend tính). */
export function projectedCost(line: ReceiptLineDraft) {
  const quantity = Number(line.quantity);
  if (!isQuantity(quantity) || !isMoney(line.unitCost)) return undefined;
  const unitCost = Number(line.unitCost);
  const stock = Math.max(0, line.stock);
  if (line.costPrice === undefined || stock === 0) return unitCost;
  return Math.round((stock * line.costPrice + quantity * unitCost) / (stock + quantity));
}
