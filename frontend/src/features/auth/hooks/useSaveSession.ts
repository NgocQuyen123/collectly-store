"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { saveSession } from "@/lib/auth-storage";
import type { Session } from "../types";

/** Lưu phiên đăng nhập vào trình duyệt rồi chuyển tới `destination`. */
export function useSaveSession(destination = "/users") {
  const router = useRouter();
  return useCallback(
    (session: Session) => {
      saveSession(session.accessToken, session.user);
      router.push(destination);
    },
    [destination, router],
  );
}
