"use client";

import { quoteOrder } from "@/features/orders/api";
import type { QuoteInput } from "@/features/orders/types";
import { useApiQuery } from "@/lib/use-api-query";

/** Xem trước tiền đơn do server tính: tạm tính, giảm giá, phí ship, miễn phí vận chuyển, tổng. */
export function useCheckoutQuote(input: QuoteInput | null) {
  const key = input && input.items.length ? `quote:${JSON.stringify(input)}` : null;
  return useApiQuery(key, () => quoteOrder(input as QuoteInput));
}
