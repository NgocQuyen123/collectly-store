import { api } from "@/lib/api";

/** Số đơn đang chờ xử lý (huy hiệu menu "Đơn hàng"). */
export const getActionableOrderCount = () => api<{ count: number }>("/admin/orders/actionable-count");

/** Số cuộc chat còn tin chưa đọc (huy hiệu menu "Chat hỗ trợ"). */
export const getUnreadChatCount = () => api<{ count: number }>("/admin/chat/conversations/unread-count");
