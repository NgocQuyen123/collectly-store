"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { notifyCartChanged } from "@/lib/browser-storage";
import { reorderMyOrder } from "../api";
import type { ReorderResult } from "../types";

/** Đưa sản phẩm của đơn cũ vào giỏ hàng. */
export function useReorder(orderId: string) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReorderResult | null>(null);
  const [error, setError] = useState("");

  async function reorder() {
    setBusy(true);
    setError("");
    setResult(null);
    try {
      setResult(await reorderMyOrder(orderId));
      notifyCartChanged();
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return { busy, result, error, reorder };
}
