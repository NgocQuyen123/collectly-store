"use client";

import { useState } from "react";
import { useRealtime } from "@/lib/realtime";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useAdminList } from "../../hooks/useAdminList";
import { useConfirm } from "../../hooks/useConfirm";
import {
  cancelOrders,
  changeOrderStatus,
  confirmOrders,
  createWaybills,
  deleteOrders,
  getAdminOrders,
} from "../api";
import type { AdminOrdersFilters, BulkOrderResult } from "../types";

/** "Đã xác nhận 3/5 đơn. Lỗi: …" — gộp các lỗi giống nhau. */
function summarize(verb: string, result: BulkOrderResult) {
  const errors = [...new Set(result.results.filter((item) => !item.ok).map((item) => item.error))];
  return `Đã ${verb} ${result.succeeded}/${result.results.length} đơn.${errors.length ? ` Lỗi: ${errors.join("; ")}` : ""}`;
}

const INITIAL: AdminOrdersFilters = {
  search: "",
  status: "",
  paymentStatus: "",
  paymentMethod: "",
  from: "",
  to: "",
  manualReview: "",
  channel: "",
};

/** Danh sách đơn admin (UC27): lọc, chọn nhiều, tạo / in vận đơn hàng loạt; tự làm mới khi có đơn mới. */
export function useAdminOrders() {
  const list = useAdminList("admin-orders", INITIAL, getAdminOrders);
  const [selected, setSelected] = useState<string[]>([]);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  useRealtime("notification", list.reload);

  const ids = list.data?.data.map((order) => order._id) ?? [];
  return {
    ...list,
    action,
    dialog,
    selected,
    toggle: (id: string) =>
      setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])),
    toggleAll: () => setSelected((current) => (ids.every((id) => current.includes(id)) ? [] : ids)),
    clearSelection: () => setSelected([]),
    /** Đổi trạng thái một đơn ngay trên danh sách (backend kiểm luật chuyển trạng thái). */
    async changeOne(id: string, status: string, note?: string) {
      const result = await action.run(() => changeOrderStatus(id, status, note), "Đã đổi trạng thái đơn hàng.");
      if (result) list.reload();
      return Boolean(result);
    },
    confirmChange: confirm,
    async bulkConfirm() {
      const ok = await confirm({
        title: "Xác nhận đơn hàng loạt",
        message: `Xác nhận ${selected.length} đơn đã chọn? Đơn chuyển khoản chưa thanh toán hoặc không ở trạng thái "Chờ xác nhận" sẽ bị bỏ qua.`,
        confirmLabel: "Xác nhận",
      });
      if (!ok) return;
      const result = await action.run(
        () => confirmOrders(selected),
        (value) => summarize("xác nhận", value),
      );
      if (result) {
        setSelected([]);
        list.reload();
      }
    },
    async bulkCancel(reason: string) {
      const result = await action.run(
        () => cancelOrders(selected, reason),
        (value) => summarize("huỷ", value),
      );
      if (result) {
        setSelected([]);
        list.reload();
      }
    },
    async bulkDelete() {
      const ok = await confirm({
        title: "Xoá đơn hàng",
        message: `Xoá hẳn ${selected.length} đơn đã chọn khỏi hệ thống? Không khôi phục được. Chỉ xoá được đơn đã huỷ / hết hạn chưa nhận tiền; đơn khác sẽ bị bỏ qua.`,
        confirmLabel: "Xoá",
        danger: true,
      });
      if (!ok) return;
      const result = await action.run(
        () => deleteOrders(selected),
        (value) => summarize("xoá", value),
      );
      if (result) {
        setSelected([]);
        list.reload();
      }
    },
    async bulkWaybills() {
      const result = await action.run(
        () => createWaybills(selected),
        (value) => {
          const failed = value.results.filter((item) => !item.ok);
          return `Đã thêm ${value.created}/${value.results.length} đơn vào file Excel vận đơn.${failed.length ? ` Lỗi: ${failed.map((item) => item.error).join("; ")}` : ""}`;
        },
      );
      if (result) {
        setSelected([]);
        list.reload();
      }
    },
  };
}
