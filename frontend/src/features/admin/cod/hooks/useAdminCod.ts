"use client";

import { useState } from "react";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useAdminList } from "../../hooks/useAdminList";
import { getCodOrders, recordCod, undoCod } from "../api";
import type { CodResult, CodRow } from "../types";

export function useAdminCod() {
  const list = useAdminList("cod", { state: "", search: "" }, getCodOrders);
  const action = useAdminAction();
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
    if (!window.confirm("Xóa ghi nhận đối soát của đơn này?")) return;
    const done = await action.run(() => undoCod(id), "Đã xóa ghi nhận đối soát.");
    if (done) list.reload();
  }

  return { list, action, result, record, undo };
}
