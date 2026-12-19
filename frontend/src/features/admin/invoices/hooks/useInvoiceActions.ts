"use client";

import { useAdminAction } from "../../hooks/useAdminAction";
import { cancelInvoice, issueInvoice, sendInvoice } from "../api";

/** Phát hành / gửi email / huỷ hóa đơn; `onChanged` để tải lại màn đang xem. */
export function useInvoiceActions(onChanged: () => void) {
  const action = useAdminAction();

  async function perform(run: () => Promise<unknown>, message: string) {
    const result = await action.run(run, message);
    if (result !== undefined) onChanged();
    return result !== undefined;
  }

  return {
    action,
    issue: (orderId: string) => perform(() => issueInvoice(orderId), "Đã phát hành hóa đơn."),
    send: (id: string) => perform(() => sendInvoice(id), "Đã gửi hóa đơn tới email khách hàng."),
    cancel: (id: string, reason: string) => perform(() => cancelInvoice(id, reason), "Đã huỷ hóa đơn."),
  };
}
