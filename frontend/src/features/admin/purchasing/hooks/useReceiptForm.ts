"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toDateInput } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import type { StockRow } from "../../inventory/types";
import { createStockReceipt, getSuppliers } from "../api";
import { addReceiptLine, receiptTotals, validateReceiptLines, type ReceiptLineDraft } from "../receipt-form-model";
import { receiptPath } from "../types";

/** Ngày nhận hàng: hôm nay → để backend lấy giờ hiện tại; ngày trước đó → 12 giờ trưa ngày đó (giờ máy). */
function receivedAtValue(date: string, today: string) {
  if (!date || date === today) return undefined;
  return new Date(`${date}T12:00:00`).toISOString();
}

/** Form tạo phiếu nhập kho: chọn nhà cung cấp, thêm phiên bản, số lượng, giá nhập. */
export function useReceiptForm() {
  const router = useRouter();
  const suppliers = useApiQuery("receipt-suppliers", () => getSuppliers({}));
  const action = useAdminAction();
  const [today] = useState(() => toDateInput(new Date()));
  const [supplierId, setSupplierId] = useState("");
  const [receivedAt, setReceivedAt] = useState(today);
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<ReceiptLineDraft[]>([]);

  const updateLine = (sku: string, patch: Partial<ReceiptLineDraft>) =>
    setLines((current) => current.map((line) => (line.sku === sku ? { ...line, ...patch } : line)));

  return {
    suppliers: suppliers.data ?? [],
    suppliersError: suppliers.error,
    supplierId,
    setSupplierId,
    today,
    receivedAt,
    setReceivedAt,
    note,
    setNote,
    lines,
    selected: new Set(lines.map((line) => line.sku)),
    totals: receiptTotals(lines),
    action,
    addLine: (row: StockRow) => setLines((current) => addReceiptLine(current, row)),
    updateLine,
    removeLine: (sku: string) => setLines((current) => current.filter((line) => line.sku !== sku)),
    async submit() {
      const checked = validateReceiptLines(lines);
      if (!checked.items) {
        action.setNotice({ tone: "error", text: checked.error ?? "Phiếu nhập chưa hợp lệ." });
        return;
      }
      if (receivedAt > today) {
        action.setNotice({ tone: "error", text: "Ngày nhận hàng không được sau hôm nay." });
        return;
      }
      const items = checked.items;
      const receipt = await action.run(() =>
        createStockReceipt({
          supplierId: supplierId || undefined,
          items,
          note: note.trim() || undefined,
          receivedAt: receivedAtValue(receivedAt, today),
        }),
      );
      if (receipt) router.push(`${receiptPath(receipt._id)}&created=1`);
    },
  };
}
