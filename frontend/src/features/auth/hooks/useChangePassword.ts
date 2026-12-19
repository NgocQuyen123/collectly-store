"use client";

import { useState, type FormEvent } from "react";
import { errorText } from "@/lib/api";
import { changePassword } from "../api";
import { isStrongPassword } from "./useRegisterForm";

/** Đổi mật khẩu khi đã đăng nhập (UC05). */
export function useChangePassword() {
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const data = new FormData(formElement);
    const current = String(data.get("currentPassword") ?? "");
    const next = String(data.get("newPassword") ?? "");
    if (!isStrongPassword(next))
      return setMessage({ type: "error", text: "Mật khẩu mới tối thiểu 8 ký tự, gồm cả chữ và số." });
    if (next === current) return setMessage({ type: "error", text: "Mật khẩu mới phải khác mật khẩu hiện tại." });
    if (next !== String(data.get("confirmPassword") ?? ""))
      return setMessage({ type: "error", text: "Mật khẩu xác nhận chưa khớp." });
    setBusy(true);
    try {
      const result = await changePassword(current, next);
      setMessage({ type: "success", text: result.message });
      formElement.reset();
    } catch (cause) {
      setMessage({ type: "error", text: errorText(cause) });
    } finally {
      setBusy(false);
    }
  }

  return { message, busy, handleSubmit };
}
