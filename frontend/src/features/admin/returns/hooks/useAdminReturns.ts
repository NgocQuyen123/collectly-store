"use client";

import { useState } from "react";
import type { ReturnRequest } from "@/features/returns/types";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useAdminList } from "../../hooks/useAdminList";
import { getReturns, receiveReturn, reviewReturn } from "../api";

type Dialog = "reject" | "receive" | null;

/** Danh sách yêu cầu trả hàng + thao tác duyệt / từ chối / nhận hàng. */
export function useAdminReturns() {
  const list = useAdminList("returns", { status: "pending", search: "" }, getReturns);
  const action = useAdminAction();
  const [selected, setSelected] = useState<ReturnRequest | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);

  async function apply(task: () => Promise<ReturnRequest>, success: string) {
    const updated = await action.run(task, success);
    if (updated) {
      setSelected(updated);
      setDialog(null);
      list.reload();
    }
  }

  return {
    list,
    action,
    selected,
    dialog,
    select: setSelected,
    openDialog: setDialog,
    approve: (request: ReturnRequest) => apply(() => reviewReturn(request._id, true), request.type === "refund" ? "Đã chuyển yêu cầu sang Tài chính → Hoàn tiền." : "Đã duyệt yêu cầu. Khách sẽ được hướng dẫn gửi hàng."),
    reject: (request: ReturnRequest, note: string) => apply(() => reviewReturn(request._id, false, note), "Đã từ chối yêu cầu."),
    receive: (request: ReturnRequest, input: Parameters<typeof receiveReturn>[1]) =>
      apply(
        () => receiveReturn(request._id, input),
        request.type === "refund" ? "Đã nhận hàng. Khoản hoàn tiền đã được tạo trong mục Hoàn tiền." : "Đã nhận hàng trả.",
      ),
  };
}
