"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { cancelReturn } from "../api";

/** Khách rút yêu cầu đổi/trả; `onDone` để tải lại danh sách. */
export function useCancelReturn(onDone: () => void) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function cancel(id: string) {
    if (!window.confirm("Bạn chắc chắn muốn hủy yêu cầu đổi/trả này?")) return;
    setBusyId(id);
    setError("");
    try {
      await cancelReturn(id);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusyId(null);
      // Cả khi lỗi: yêu cầu có thể vừa được cửa hàng xử lý.
      onDone();
    }
  }

  return { busyId, error, cancel };
}
