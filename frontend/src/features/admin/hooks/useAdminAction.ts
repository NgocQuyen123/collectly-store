"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";

type Notice = { tone: "success" | "error"; text: string } | null;

/** Chạy một thao tác admin: khoá nút khi đang chạy, hiện thông báo thành công / lỗi. */
export function useAdminAction() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  async function run<T>(action: () => Promise<T>, success?: string | ((result: T) => string)) {
    setBusy(true);
    setNotice(null);
    try {
      const result = await action();
      if (success) setNotice({ tone: "success", text: typeof success === "function" ? success(result) : success });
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
