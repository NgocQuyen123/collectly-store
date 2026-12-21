import { api, downloadFile } from "@/lib/api";
import type { RevenueReport } from "./revenue-report-html";
import { toQuery } from "../hooks/useAdminList";
import type { Dashboard, DashboardRange, ExportType, FreeShippingStats } from "./types";

export const getDashboard = (range: DashboardRange) => api<Dashboard>(`/admin/dashboard?range=${range}`);

export const getFreeShippingStats = (from: string, to: string) =>
  api<FreeShippingStats>(`/admin/reports/free-shipping?${toQuery({ from, to })}`);

export type ReportPreview = { headers: string[]; rows: (string | number | boolean)[][]; total: number };

export const previewReport = (type: ExportType, from: string, to: string) =>
  api<ReportPreview>(`/admin/reports/preview?${toQuery({ type, from, to })}`);

export const getRevenueReport = (from: string, to: string) =>
  api<RevenueReport>(`/admin/reports/revenue?${toQuery({ type: "revenue", from, to })}`);

export const exportReport = (type: ExportType, from: string, to: string) =>
  downloadFile(`/admin/reports/export?${toQuery({ type, from, to, format: "xlsx" })}`, `bao-cao-${type}-${from}-${to}.xlsx`);
