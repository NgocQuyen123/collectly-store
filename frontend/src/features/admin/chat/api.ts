import type { ChatMessage, Conversation, SendMessageInput } from "@/features/chat/types";
import type { Order } from "@/features/orders/types";
import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";

export type ConversationList = { data: Conversation[]; unread: number };

export type ConversationDetail = {
  conversation: Conversation;
  messages: ChatMessage[];
  customer: { _id: string; name: string; email?: string; phone?: string } | null;
  orders: Pick<Order, "_id" | "code" | "totalPrice" | "status" | "paymentStatus" | "createdAt">[];
};

export const getConversations = (filters: { status: string; search: string; unread: string }) =>
  api<ConversationList>(`/admin/chat/conversations?${toQuery(filters)}`);

export const getConversation = (id: string, before?: string) =>
  api<ConversationDetail>(`/admin/chat/conversations/${id}?${toQuery({ before })}`);

export const sendStaffMessage = (id: string, input: SendMessageInput) =>
  api<ChatMessage>(`/admin/chat/conversations/${id}/messages`, { method: "POST", body: JSON.stringify(input) });

export const markConversationRead = (id: string) => api<{ ok: boolean }>(`/admin/chat/conversations/${id}/read`, { method: "PATCH" });

export const setConversationStatus = (id: string, status: "open" | "closed") =>
  api<Conversation>(`/admin/chat/conversations/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
