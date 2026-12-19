import type { Order } from "@/features/orders/types";
import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type {
  AdminOrderDetail,
  AdminOrdersFilters,
  AdminOrdersPage,
  BulkWaybillResult,
  WaybillDraft,
  WaybillInput,
} from "./types";

export const ORDERS_PAGE_SIZE = 20;

export const getAdminOrders = (
  filters: Partial<AdminOrdersFilters> & { userId?: string },
  page: number,
  limit = ORDERS_PAGE_SIZE,
) => api<AdminOrdersPage>(`/admin/orders?${toQuery({ ...filters, page, limit })}`);

/** Đường dẫn trang chi tiết đơn trong quản trị. */
export const adminOrderPath = (id: string) => `/admin/orders/detail?id=${id}`;

export const getAdminOrder = (id: string) => api<AdminOrderDetail>(`/admin/orders/${id}`);

const patch = (path: string, body?: unknown) =>
  api<Order>(path, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) });

export const confirmOrder = (id: string) => patch(`/admin/orders/${id}/confirm`);

export const cancelOrder = (id: string, reason: string) => patch(`/admin/orders/${id}/cancel`, { reason });

export const setShippingStatus = (id: string, status: "shipping" | "delivered" | "returning", note?: string) =>
  patch(`/admin/orders/${id}/shipping-status`, { status, note });

export const changeOrderStatus = (id: string, status: string, note?: string) =>
  patch(`/admin/orders/${id}/status`, { status, note });

export const markReturnReceived = (id: string, note?: string) => patch(`/admin/orders/${id}/return-received`, { note });

export const getWaybillDraft = (id: string) => api<WaybillDraft>(`/admin/orders/${id}/waybill-draft`);

export const createWaybill = (id: string, input: WaybillInput) =>
  api<Order>(`/admin/orders/${id}/waybill`, { method: "POST", body: JSON.stringify(input) });

export const cancelWaybill = (id: string, note?: string) =>
  api<Order>(`/admin/orders/${id}/waybill${note ? `?note=${encodeURIComponent(note)}` : ""}`, { method: "DELETE" });

export const createWaybills = (ids: string[]) =>
  api<BulkWaybillResult>("/admin/orders/waybills/bulk", { method: "POST", body: JSON.stringify({ ids }) });

export const printWaybills = (ids: string[]) =>
  api<{ url: string }>("/admin/orders/waybills/print", { method: "POST", body: JSON.stringify({ ids }) });
