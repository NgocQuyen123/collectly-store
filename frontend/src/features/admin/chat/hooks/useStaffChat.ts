"use client";

import { useEffect, useState } from "react";
import type { ChatEvent, ChatMessage, Conversation } from "@/features/chat/types";
import { errorText, uploadImage } from "@/lib/api";
import { mergeMessages, newClientId } from "@/lib/message-list";
import { useRealtime } from "@/lib/realtime";
import { useApiQuery } from "@/lib/use-api-query";
import {
  getConversation,
  getConversations,
  markConversationRead,
  sendStaffMessage,
  setConversationStatus,
  type ConversationDetail,
} from "../api";

type Filters = { status: string; search: string; unread: string };

/** Hộp thư chat nhân viên: danh sách hội thoại + hội thoại đang mở, cập nhật realtime. */
export function useStaffChat() {
  const [filters, setFilters] = useState<Filters>({ status: "open", search: "", unread: "" });
  const list = useApiQuery(`chat-list:${JSON.stringify(filters)}`, () => getConversations(filters));
  const [selectedId, setSelectedId] = useState("");
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const current = detail?.conversation._id === selectedId ? detail : null;

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    getConversation(selectedId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(errorText(cause, "Không tải được hội thoại."));
      });
    void markConversationRead(selectedId).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [selectedId]);

  const upsertConversation = (conversation: Conversation) =>
    list.data &&
    list.setData({
      ...list.data,
      data: [conversation, ...list.data.data.filter((item) => item._id !== conversation._id)],
    });

  useRealtime("chat", (data) => {
    const { conversation, message } = data as ChatEvent;
    if (conversation) {
      const opened = conversation._id === selectedId;
      upsertConversation(opened ? { ...conversation, unreadForStaff: 0 } : conversation);
      if (opened && message?.sender === "customer") void markConversationRead(selectedId).catch(() => undefined);
    }
    if (message && message.conversationId === selectedId) {
      setDetail((value) => (value ? { ...value, messages: mergeMessages(value.messages, [message]) } : value));
    }
  });

  async function send(content: string, files: File[]) {
    if (!current) return false;
    setSending(true);
    setError("");
    const clientId = newClientId();
    try {
      const images = await Promise.all(files.map((file) => uploadImage(file)));
      const optimistic: ChatMessage = {
        _id: clientId,
        clientId,
        conversationId: current.conversation._id,
        sender: "staff",
        content,
        images,
        createdAt: new Date().toISOString(),
        pending: true,
      };
      setDetail((value) => (value ? { ...value, messages: mergeMessages(value.messages, [optimistic]) } : value));
      const saved = await sendStaffMessage(current.conversation._id, { content: content || undefined, images, clientId });
      setDetail((value) => (value ? { ...value, messages: mergeMessages(value.messages, [saved]) } : value));
      return true;
    } catch (cause) {
      setError(errorText(cause, "Không gửi được tin nhắn."));
      setDetail((value) =>
        value ? { ...value, messages: value.messages.map((item) => (item.clientId === clientId ? { ...item, pending: false, failed: true } : item)) } : value,
      );
      return false;
    } finally {
      setSending(false);
    }
  }

  async function loadOlder() {
    if (!current || current.messages.length === 0) return;
    const older = await getConversation(current.conversation._id, current.messages[0].createdAt).catch(() => null);
    if (older) setDetail((value) => (value ? { ...value, messages: mergeMessages(value.messages, older.messages) } : value));
  }

  async function toggleStatus() {
    if (!current) return;
    const next = current.conversation.status === "open" ? "closed" : "open";
    try {
      const updated = await setConversationStatus(current.conversation._id, next);
      setDetail((value) => (value ? { ...value, conversation: updated } : value));
      upsertConversation(updated);
    } catch (cause) {
      setError(errorText(cause));
    }
  }

  return {
    filters,
    setFilter: (patch: Partial<Filters>) => setFilters((value) => ({ ...value, ...patch })),
    list,
    selectedId,
    select(id: string) {
      setSelectedId(id);
      const item = list.data?.data.find((conversation) => conversation._id === id);
      if (item?.unreadForStaff && list.data) {
        list.setData({
          unread: Math.max(0, list.data.unread - 1),
          data: list.data.data.map((conversation) => (conversation._id === id ? { ...conversation, unreadForStaff: 0 } : conversation)),
        });
      }
    },
    current,
    error,
    sending,
    send,
    loadOlder,
    toggleStatus,
  };
}
