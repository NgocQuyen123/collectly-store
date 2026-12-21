"use client";

import { useEffect, useEffectEvent } from "react";
import { usePathname } from "next/navigation";
import { realtimeUrl } from "./api";
import { AUTH_CHANGE_EVENT, getToken, sessionScope } from "./auth-storage";

type Handler = (data: unknown) => void;

const handlers = new Map<string, Set<Handler>>();
let source: EventSource | null = null;
let sourceToken: string | null = null;

/** Một kết nối SSE dùng chung cho cả trang; tự nối lại khi đăng nhập/đăng xuất. */
function ensureConnection() {
  if (typeof window === "undefined") return;
  const token = handlers.size ? getToken() : null;
  if (token === sourceToken && source) return;
  source?.close();
  listeners.clear();
  source = null;
  sourceToken = token;
  if (!token) return;
  source = new EventSource(realtimeUrl(token));
  for (const type of handlers.keys()) attach(type);
}

const listeners = new Map<string, (event: MessageEvent<string>) => void>();

function attach(type: string) {
  if (!source || listeners.has(`${sourceToken}:${type}`)) return;
  const listener = (event: MessageEvent<string>) => {
    let data: unknown = event.data;
    try {
      data = JSON.parse(event.data);
    } catch {
      // giữ nguyên chuỗi
    }
    handlers.get(type)?.forEach((handler) => handler(data));
  };
  listeners.set(`${sourceToken}:${type}`, listener);
  source.addEventListener(type, listener as EventListener);
}

if (typeof window !== "undefined") {
  window.addEventListener(AUTH_CHANGE_EVENT, ensureConnection);
  window.addEventListener("storage", ensureConnection);
}

/** Đăng ký nhận sự kiện realtime (`notification`, `chat`…) khi component còn hiển thị. */
export function useRealtime(type: string, handler: Handler) {
  const onEvent = useEffectEvent(handler);
  const scope = sessionScope(usePathname());
  useEffect(() => {
    const wrapped: Handler = (data) => onEvent(data);
    const set = handlers.get(type) ?? new Set<Handler>();
    set.add(wrapped);
    handlers.set(type, set);
    ensureConnection();
    attach(type);
    return () => {
      set.delete(wrapped);
      if (!set.size) handlers.delete(type);
      if (!handlers.size) ensureConnection();
    };
  }, [type, scope]);
}
