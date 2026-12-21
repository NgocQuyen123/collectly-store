import type { Order } from "@/features/orders/types";
import { api, downloadFile } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";
import type {
  AdminEditOrderInput,
  AdminOrderDetail,
  AdminOrdersFilters,
  AdminOrdersPage,
  BulkOrderResult,
  BulkWaybillResult,
  CreateManualOrderInput,
  ManualCustomer,
  ManualOrderInput,
  ManualOrderQuote,
  ManualProduct,
  OrderEditSummary,
  OrderRefundInput,
  OrderRefundSummary,
  WaybillDraft,
  WaybillInput,
  WaybillQueueRow,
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

export const confirmOrders = (ids: string[]) =>
  api<BulkOrderResult>("/admin/orders/bulk/confirm", { method: "POST", body: JSON.stringify({ ids }) });

export const cancelOrders = (ids: string[], reason: string) =>
  api<BulkOrderResult>("/admin/orders/bulk/cancel", { method: "POST", body: JSON.stringify({ ids, reason }) });

/** Xoá hẳn đơn đã huỷ / hết hạn chưa thu tiền (chỉ admin). */
export const deleteOrder = (id: string) => api<{ id: string }>(`/admin/orders/${id}`, { method: "DELETE" });

export const deleteOrders = (ids: string[]) =>
  api<BulkOrderResult>("/admin/orders/bulk/delete", { method: "POST", body: JSON.stringify({ ids }) });

/* ---- Vận đơn qua file Excel ---- */

export const adminWaybillQueuePath = "/admin/orders/waybills";

export const getWaybillQueue = () => api<WaybillQueueRow[]>("/admin/orders/waybills/pending");

/** Tải file Excel gồm đúng các đơn trong `ids` (đơn đang chờ xuất). */
export const downloadWaybillSheet = (ids: string[]) =>
  downloadFile("/admin/orders/waybills/export", "van-don-viettelpost.xlsx", { ids });

/** Đã import file lên ViettelPost → các đơn rời hàng đợi. */
export const markWaybillsExported = (ids: string[]) =>
  api<{ updated: number }>("/admin/orders/waybills/exported", { method: "POST", body: JSON.stringify({ ids }) });

/** Nhập mã vận đơn ViettelPost cấp sau khi import. */
export const assignTrackingCode = (id: string, trackingCode: string) =>
  patch(`/admin/orders/${id}/tracking-code`, { trackingCode });

export const createWaybills = (ids: string[]) =>
  api<BulkWaybillResult>("/admin/orders/waybills/bulk", { method: "POST", body: JSON.stringify({ ids }) });

/* ---- Tạo đơn thủ công ---- */

export const searchOrderCustomers = (search: string) =>
  api<ManualCustomer[]>(`/admin/orders/manual/customers?${toQuery({ search })}`);

/** Phiên bản đang bán theo tên / SKU (nhân viên chỉ có quyền đơn hàng vẫn tìm được). */
export const searchOrderProducts = (search: string) =>
  api<ManualProduct[]>(`/admin/orders/manual/products?${toQuery({ search })}`);

export const quoteManualOrder = (input: ManualOrderInput) =>
  api<ManualOrderQuote>("/admin/orders/manual/quote", { method: "POST", body: JSON.stringify(input) });

export const createManualOrder = (input: CreateManualOrderInput) =>
  api<Order>("/admin/orders/manual", { method: "POST", body: JSON.stringify(input) });

/* ---- Sửa đơn ---- */

export const previewOrderEdit = (id: string, input: AdminEditOrderInput) =>
  api<OrderEditSummary>(`/admin/orders/${id}/edit/preview`, { method: "POST", body: JSON.stringify(input) });

export const editOrder = (id: string, input: AdminEditOrderInput) =>
  api<OrderEditSummary & { order: Order }>(`/admin/orders/${id}/edit`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const adminOrderEditPath = (id: string) => `/admin/orders/edit?id=${id}`;

/* ---- Hoàn tiền theo đơn (quyền "payments") ---- */

export const getOrderRefunds = (id: string) => api<OrderRefundSummary>(`/admin/orders/${id}/refunds`);

export const createOrderRefund = (id: string, input: OrderRefundInput) =>
  api<unknown>(`/admin/orders/${id}/refunds`, { method: "POST", body: JSON.stringify(input) });
