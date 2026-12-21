"use client";

import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import {
  assignTrackingCode,
  cancelOrder,
  cancelWaybill,
  changeOrderStatus,
  confirmOrder,
  deleteOrder,
  getAdminOrder,
  markReturnReceived,
  setShippingStatus,
} from "../api";

/** Chi tiết đơn + các thao tác xử lý (UC27, UC28). */
export function useOrderDetail(id: string) {
  const detail = useApiQuery(`admin-order:${id}`, () => getAdminOrder(id));
  const action = useAdminAction();

  const perform = async (run: () => Promise<unknown>, message: string) => {
    const result = await action.run(run, message);
    if (result) {
      detail.reload();
    }
    return !!result;
  };

  return {
    order: detail.data,
    error: detail.error,
    reload: detail.reload,
    action,
    confirm: () => perform(() => confirmOrder(id), "Đã xác nhận đơn hàng."),
    changeStatus: (status: string, note?: string) =>
      perform(() => changeOrderStatus(id, status, note), "Đã đổi trạng thái đơn hàng."),
    cancel: (reason: string) => perform(() => cancelOrder(id, reason), "Đã huỷ đơn hàng."),
    /** Xoá hẳn đơn; thành công thì không tải lại (đơn đã không còn) mà để màn hình quay về danh sách. */
    remove: async () => Boolean(await action.run(() => deleteOrder(id), "Đã xoá đơn hàng.")),
    assignTrackingCode: (trackingCode: string) =>
      perform(() => assignTrackingCode(id, trackingCode), "Đã gán mã vận đơn cho đơn hàng."),
    cancelWaybill: (note?: string) =>
      perform(() => cancelWaybill(id, note), "Đã huỷ vận đơn, đơn quay lại trạng thái đã xác nhận."),
    setShipping: (status: "shipping" | "delivered" | "returning", note?: string) =>
      perform(() => setShippingStatus(id, status, note), "Đã cập nhật trạng thái giao hàng."),
    returnReceived: (note?: string) => perform(() => markReturnReceived(id, note), "Đã nhận hàng hoàn về kho."),
    afterWaybill() {
      action.setNotice({
        tone: "success",
        text: "Đã thêm vào file Excel vận đơn. Vào Đơn hàng → Vận đơn chờ xuất để tải file import lên ViettelPost.",
      });
      detail.reload();
    },
  };
}
