"use client";

import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import {
  cancelOrder,
  cancelWaybill,
  confirmOrder,
  getAdminOrder,
  markReturnReceived,
  printWaybills,
  setShippingStatus,
} from "../api";

/** Chi tiết đơn + các thao tác xử lý (UC27, UC28). `onChanged`: làm mới danh sách bên ngoài. */
export function useOrderDetail(id: string, onChanged: () => void) {
  const detail = useApiQuery(`admin-order:${id}`, () => getAdminOrder(id));
  const action = useAdminAction();

  const perform = async (run: () => Promise<unknown>, message: string) => {
    const result = await action.run(run, message);
    if (result) {
      detail.reload();
      onChanged();
    }
    return !!result;
  };

  return {
    order: detail.data,
    error: detail.error,
    reload: detail.reload,
    action,
    confirm: () => perform(() => confirmOrder(id), "Đã xác nhận đơn hàng."),
    cancel: (reason: string) => perform(() => cancelOrder(id, reason), "Đã huỷ đơn hàng."),
    cancelWaybill: (note?: string) => perform(() => cancelWaybill(id, note), "Đã huỷ vận đơn, đơn quay lại trạng thái đã xác nhận."),
    setShipping: (status: "shipping" | "delivered" | "returning", note?: string) =>
      perform(() => setShippingStatus(id, status, note), "Đã cập nhật trạng thái giao hàng."),
    returnReceived: (note?: string) => perform(() => markReturnReceived(id, note), "Đã nhận hàng hoàn về kho."),
    async print() {
      const result = await action.run(() => printWaybills([id]));
      if (result?.url) window.open(result.url, "_blank", "noopener");
    },
    afterWaybill() {
      action.setNotice({ tone: "success", text: "Đã tạo vận đơn ViettelPost." });
      detail.reload();
      onChanged();
    },
  };
}
