"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useConfirm } from "../../hooks/useConfirm";
import { downloadWaybillSheet, getWaybillQueue, markWaybillsExported } from "../api";

/** Hàng đợi vận đơn chờ xuất file Excel: tải file, sau đó xác nhận đã import lên ViettelPost để làm trống danh sách. */
export function useWaybillQueue() {
  const queue = useApiQuery("waybill-queue", getWaybillQueue);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  /** Các đơn trong lần tải file gần nhất — chính các đơn này sẽ được đánh dấu "đã import". */
  const [downloaded, setDownloaded] = useState<string[]>([]);
  const rows = queue.data ?? [];
  const queuedIds = new Set(rows.map((row) => row._id));
  const pendingImport = downloaded.filter((id) => queuedIds.has(id));

  return {
    rows,
    loading: queue.loading,
    error: queue.error,
    reload: queue.reload,
    action,
    dialog,
    pendingImport: pendingImport.length,
    async download() {
      const ids = rows.map((row) => row._id);
      const ok = await action.run(async () => {
        await downloadWaybillSheet(ids);
        return true;
      });
      if (ok) {
        setDownloaded(ids);
        action.setNotice({
          tone: "success",
          text: `Đã tải file gồm ${ids.length} vận đơn. Import lên ViettelPost xong thì bấm "Đã import lên ViettelPost".`,
        });
      }
    },
    async markImported() {
      const ids = pendingImport;
      const ok = await confirm({
        title: "Đã import lên ViettelPost?",
        message: `${ids.length} đơn sẽ rời danh sách chờ xuất. Chỉ bấm khi bạn đã import file vừa tải lên ViettelPost — nếu không, lần sau file mới sẽ không còn các đơn này.`,
        confirmLabel: "Đã import",
      });
      if (!ok) return;
      const result = await action.run(
        () => markWaybillsExported(ids),
        (value) => `Đã đánh dấu ${value.updated} đơn là đã import. Nhớ nhập mã vận đơn ViettelPost cấp vào từng đơn.`,
      );
      if (result) {
        setDownloaded([]);
        queue.reload();
      }
    },
  };
}
