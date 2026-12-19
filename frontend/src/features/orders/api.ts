import { api } from "@/lib/api";
import type {
  CustomerEditInput,
  CustomerEditSummary,
  CustomerOrderDetail,
  Order,
  OrderListPage,
  OrderQuote,
  OrderStatus,
  QuoteInput,
  RefundAccount,
  ReorderResult,
} from "./types";

export function getMyOrders(status: OrderStatus | "", page: number) {
  const params = new URLSearchParams({ page: String(page) });
  if (status) params.set("status", status);
  return api<OrderListPage>(`/orders/me?${params.toString()}`);
}

export const getMyOrder = (id: string) => api<CustomerOrderDetail>(`/orders/me/${id}`);

export const cancelMyOrder = (id: string, reason: string, refundAccount?: RefundAccount) =>
  api<Order>(`/orders/me/${id}/cancel`, { method: "POST", body: JSON.stringify({ reason, refundAccount }) });

export const reorderMyOrder = (id: string) => api<ReorderResult>(`/orders/me/${id}/reorder`, { method: "POST" });

export const quoteOrder = (input: QuoteInput) =>
  api<OrderQuote>("/orders/quote", { method: "POST", body: JSON.stringify(input) });

/** Xem trước khi sửa người nhận / địa chỉ (phí ship mới, tổng mới). */
export const previewMyOrderEdit = (id: string, input: CustomerEditInput) =>
  api<CustomerEditSummary>(`/orders/me/${id}/edit/preview`, { method: "POST", body: JSON.stringify(input) });

export const editMyOrder = (id: string, input: CustomerEditInput) =>
  api<CustomerEditSummary & { order: CustomerOrderDetail }>(`/orders/me/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
