"use client";

import { useSyncExternalStore } from "react";
import { AUTH_CHANGE_EVENT, getStoredUser, type SessionUser } from "./auth-storage";

let cachedRaw: string | null = null;
let cachedUser: SessionUser | null = null;

function snapshot() {
  const user = getStoredUser();
  const raw = user ? JSON.stringify(user) : null;
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedUser = user;
  }
  return cachedUser;
}

function subscribe(callback: () => void) {
  window.addEventListener(AUTH_CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Người dùng đang đăng nhập (null khi chưa đăng nhập hoặc đang render phía server). */
export function useSession() {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}
