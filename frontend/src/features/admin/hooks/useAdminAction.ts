"use client";

import { useEffect, useRef, useState } from "react";
import { errorText } from "@/lib/api";

type Notice = { tone: "success" | "error"; text: string } | null;

/** Chạy một thao tác admin: khoá nút khi đang chạy, hiện thông báo thành công / lỗi. */
export function useAdminAction() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Thông báo thành công tự tắt sau 6 giây; lỗi giữ nguyên để người dùng kịp đọc.
  useEffect(() => () => clearTimeout(timer.current), []);

  async function run<T>(action: () => Promise<T>, success?: string | ((result: T) => string)) {
    clearTimeout(timer.current);
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      if (success) {
        setNotice({ tone: "success", text: typeof success === "function" ? success(result) : success });
        timer.current = setTimeout(() => setNotice((current) => (current?.tone === "success" ? null : current)), 6000);
      }
      return result;
    } catch (cause) {
      setNotice({ tone: "error", text: errorText(cause) });
      return undefined;
    } finally {
      setBusy(false);
    }
  }

  return { busy, notice, setNotice, run, clear: () => setNotice(null) };
}
