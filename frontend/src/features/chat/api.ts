import { api } from "@/lib/api";
import type { ChatMessage, MyChat, SendMessageInput } from "./types";

export const getMyChat = (before?: string) =>
  api<MyChat>(`/chat/me${before ? `?before=${encodeURIComponent(before)}` : ""}`);

export const sendMyMessage = (input: SendMessageInput) =>
  api<ChatMessage>("/chat/me/messages", { method: "POST", body: JSON.stringify(input) });

export const markMyChatRead = () => api<unknown>("/chat/me/read", { method: "PATCH" });
