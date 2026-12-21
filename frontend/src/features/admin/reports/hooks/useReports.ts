"use client";

import { useState } from "react";
import { toDateInput } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { exportReport, getFreeShippingStats, getRevenueReport, previewReport, type ReportPreview } from "../api";
import { revenueReportHtml } from "../revenue-report-html";
import type { ExportType } from "../types";

/** Báo cáo (UC37, UC39): chọn khoảng ngày, xuất CSV, thống kê miễn phí vận chuyển. */
export function useReports() {
  const today = new Date();
  const [from, setFrom] = useState(() => toDateInput(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(() => toDateInput(today));
  const [type, setType] = useState<ExportType>("revenue");
  const action = useAdminAction();
  const [preview, setPreview] = useState<(ReportPreview & { html?: string }) | null>(null);
  const freeShipping = useApiQuery(`free-ship:${from}:${to}`, () => getFreeShippingStats(from, to));

  return {
    from,
    setFrom,
    to,
    setTo,
    type,
    setType,
    action,
    freeShipping,
    preview,
    closePreview: () => setPreview(null),
    openPreview: async () => {
      const result = await action.run(async () => {
        const table = await previewReport(type, from, to);
        if (type !== "revenue") return table;
        return { ...table, html: revenueReportHtml(await getRevenueReport(from, to), from, to) };
      });
      if (result) setPreview(result);
    },
    download: () => action.run(() => exportReport(type, from, to), "Đã tải file báo cáo."),
  };
}
