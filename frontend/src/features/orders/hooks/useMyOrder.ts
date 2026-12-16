"use client";

import { useEffect } from "react";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import { getMyOrder } from "../api";

/** Chi tiết một đơn của tôi; tự tải lại khi có thông báo realtime về đơn. */
export function useMyOrder(id: string) {
  const order = useApiQuery(`my-order:${id}`, () => getMyOrder(id));
  const { reload } = order;
  useRealtime("notification", reload);

  // Đơn chờ thanh toán: kiểm tra lại định kỳ để cập nhật khi tiền vào.
  const waiting = order.data?.status === "awaiting_payment";
  useEffect(() => {
    if (!waiting) return;
    const timer = window.setInterval(reload, 15_000);
    return () => window.clearInterval(timer);
  }, [waiting, reload]);

  return order;
}
