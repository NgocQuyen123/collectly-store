import { api, downloadFile } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type { Dashboard, DashboardRange, ExportType, FreeShippingStats } from "./types";

export const getDashboard = (range: DashboardRange) => api<Dashboard>(`/admin/dashboard?range=${range}`);

export const getFreeShippingStats = (from: string, to: string) =>
  api<FreeShippingStats>(`/admin/reports/free-shipping?${toQuery({ from, to })}`);

export const exportReport = (type: ExportType, from: string, to: string) =>
  downloadFile(`/admin/reports/export?${toQuery({ type, from, to })}`, `bao-cao-${type}-${from}-${to}.csv`);
