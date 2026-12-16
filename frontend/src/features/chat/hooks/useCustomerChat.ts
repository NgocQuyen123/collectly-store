"use client";

import { useEffect, useState } from "react";
import { errorText } from "@/lib/api";
import { OPEN_CHAT_EVENT } from "@/lib/chat-events";
import { useRealtime } from "@/lib/realtime";
import { useSession } from "@/lib/use-session";
import { getMyChat, markMyChatRead, sendMyMessage } from "../api";
import { mergeMessages, newClientId, type ChatEvent, type ChatMessage } from "../types";

/** Chat với cửa hàng (UC21): tải lịch sử, nhận tin realtime, gửi tin có ảnh, đánh dấu đã đọc. */
export function useCustomerChat() {
  const user = useSession();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<{
    userId: string;
    messages: ChatMessage[];
    online: boolean;
    unread: number;
  } | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const userId = user?.id ?? "";
  const loaded = state?.userId === userId ? state : null;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    getMyChat()
      .then((chat) => {
        if (!active) return;
        setState({
          userId,
          messages: chat.messages,
          online: chat.supportOnline,
          unread: chat.conversation?.unreadForCustomer ?? 0,
        });
        setHasMore(chat.messages.length >= 30);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [userId]);

  // Nơi khác trong trang (ví dụ "Hỏi Chuyên Gia" ở trang Cửa Hàng) yêu cầu mở khung chat.
  useEffect(() => {
    const openChat = () => {
      setOpen(true);
      setState((current) => (current?.unread ? { ...current, unread: 0 } : current));
      if (userId) void markMyChatRead().catch(() => undefined);
    };
    window.addEventListener(OPEN_CHAT_EVENT, openChat);
    return () => window.removeEventListener(OPEN_CHAT_EVENT, openChat);
  }, [userId]);

  useRealtime("chat", (data) => {
    const message = (data as ChatEvent).message;
    if (!message) return;
    setState((current) =>
      current
        ? {
            ...current,
            messages: mergeMessages(current.messages, [message]),
            unread: open || message.sender === "customer" ? current.unread : current.unread + 1,
          }
        : current,
    );
    if (open && message.sender !== "customer") void markMyChatRead().catch(() => undefined);
  });

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && loaded?.unread) {
      setState((current) => (current ? { ...current, unread: 0 } : current));
      void markMyChatRead().catch(() => undefined);
    }
  };

  const send = async (content: string, images: string[] = []) => {
    if (!loaded || (!content.trim() && !images.length)) return;
    const clientId = newClientId();
    const draft: ChatMessage = {
      _id: clientId,
      conversationId: "",
      sender: "customer",
      content: content.trim(),
      images,
      clientId,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setError("");
    setState((current) => (current ? { ...current, messages: mergeMessages(current.messages, [draft]) } : current));
    try {
      const saved = await sendMyMessage({ content: content.trim() || undefined, images, clientId });
      setState((current) => (current ? { ...current, messages: mergeMessages(current.messages, [saved]) } : current));
    } catch (cause) {
      setError(errorText(cause, "Không gửi được tin nhắn."));
      setState((current) =>
        current
          ? {
              ...current,
              messages: current.messages.map((item) =>
                item.clientId === clientId ? { ...item, pending: false, failed: true } : item,
              ),
            }
          : current,
      );
    }
  };

  const loadOlder = async () => {
    const oldest = loaded?.messages[0]?.createdAt;
    if (!oldest) return;
    const chat = await getMyChat(oldest);
    setHasMore(chat.messages.length >= 30);
    setState((current) =>
      current ? { ...current, messages: mergeMessages(chat.messages, current.messages) } : current,
    );
  };

  return {
    enabled: !!user && user.role === "customer",
    open,
    toggle,
    messages: loaded?.messages ?? [],
    online: loaded?.online ?? false,
    unread: loaded?.unread ?? 0,
    hasMore,
    loadOlder,
    send,
    error,
  };
}
