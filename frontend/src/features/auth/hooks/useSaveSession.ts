"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { isStaffUser, saveSession } from "@/lib/auth-storage";
import type { Session } from "../types";

/** Chỉ chấp nhận đường dẫn nội bộ cho `?next=` để tránh chuyển hướng ra ngoài. */
export function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : null;
}

/** Lưu phiên rồi chuyển trang: admin/nhân viên → trang quản trị; khách → `?next=` hoặc trang tài khoản. */
export function useSaveSession() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  return useCallback(
    (session: Session) => {
      saveSession(session.accessToken, session.user);
      router.push(isStaffUser(session.user) ? "/admin/dashboard" : (next ?? "/tai-khoan"));
    },
    [next, router],
  );
}
