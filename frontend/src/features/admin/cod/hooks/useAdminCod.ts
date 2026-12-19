"use client";

import { useState } from "react";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useAdminList } from "../../hooks/useAdminList";
import { useConfirm } from "../../hooks/useConfirm";
import { getCodOrders, recordCod, undoCod } from "../api";
import type { CodResult, CodRow } from "../types";

export function useAdminCod() {
  const list = useAdminList("cod", { state: "", search: "" }, getCodOrders);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const [result, setResult] = useState<CodResult | null>(null);

  async function record(rows: CodRow[], reference: string) {
    setResult(null);
    const saved = await action.run(() => recordCod(rows, reference));
    if (!saved) return false;
    setResult(saved);
    list.reload();
    return true;
  }

  async function undo(id: string) {
    const ok = await confirm({
      title: "Xóa ghi nhận đối soát",
      message: "Xóa ghi nhận đối soát của đơn này?",
      confirmLabel: "Xóa",
      danger: true,
    });
    if (!ok) return;
    const done = await action.run(() => undoCod(id), "Đã xóa ghi nhận đối soát.");
    if (done) list.reload();
  }

  return { list, action, result, record, undo, dialog };
}
