"use client";

import { useState } from "react";
import { useRealtime } from "@/lib/realtime";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useAdminList } from "../../hooks/useAdminList";
import { createWaybills, getAdminOrders, printWaybills } from "../api";
import type { AdminOrdersFilters } from "../types";

const INITIAL: AdminOrdersFilters = {
  search: "",
  status: "",
  paymentStatus: "",
  paymentMethod: "",
  from: "",
  to: "",
  manualReview: "",
};

/** Danh sách đơn admin (UC27): lọc, chọn nhiều, tạo / in vận đơn hàng loạt; tự làm mới khi có đơn mới. */
export function useAdminOrders() {
  const list = useAdminList("admin-orders", INITIAL, getAdminOrders);
  const [selected, setSelected] = useState<string[]>([]);
  const action = useAdminAction();
  useRealtime("notification", list.reload);

  const ids = list.data?.data.map((order) => order._id) ?? [];
  return {
    ...list,
    action,
    selected,
    toggle: (id: string) =>
      setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])),
    toggleAll: () => setSelected((current) => (ids.every((id) => current.includes(id)) ? [] : ids)),
    clearSelection: () => setSelected([]),
    async bulkWaybills() {
      const result = await action.run(
        () => createWaybills(selected),
        (value) => {
          const failed = value.results.filter((item) => !item.ok);
          return `Đã tạo ${value.created}/${value.results.length} vận đơn.${failed.length ? ` Lỗi: ${failed.map((item) => item.error).join("; ")}` : ""}`;
        },
      );
      if (result) {
        setSelected([]);
        list.reload();
      }
    },
    async bulkPrint() {
      const result = await action.run(() => printWaybills(selected));
      if (result?.url) window.open(result.url, "_blank", "noopener");
    },
  };
}
