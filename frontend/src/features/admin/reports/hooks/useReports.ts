"use client";

import { useState } from "react";
import { toDateInput } from "@/lib/format";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { exportReport, getFreeShippingStats } from "../api";
import type { ExportType } from "../types";

/** Báo cáo (UC37, UC39): chọn khoảng ngày, xuất CSV, thống kê miễn phí vận chuyển. */
export function useReports() {
  const today = new Date();
  const [from, setFrom] = useState(() => toDateInput(new Date(today.getFullYear(), today.getMonth(), 1)));
  const [to, setTo] = useState(() => toDateInput(today));
  const [type, setType] = useState<ExportType>("revenue");
  const action = useAdminAction();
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
    download: () => action.run(() => exportReport(type, from, to), "Đã tải file báo cáo."),
  };
}
