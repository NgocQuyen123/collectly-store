"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { getMyOrders } from "../api";
import type { OrderStatus } from "../types";

/** Danh sách đơn của tôi theo tab trạng thái (UC17). */
export function useMyOrders() {
  const [status, setStatusState] = useState<OrderStatus | "">("");
  const [page, setPage] = useState(1);
  const orders = useApiQuery(`my-orders:${status}:${page}`, () => getMyOrders(status, page));
  return {
    status,
    page,
    setPage,
    setStatus: (next: OrderStatus | "") => {
      setStatusState(next);
      setPage(1);
    },
    orders,
  };
}
