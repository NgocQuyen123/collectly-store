"use client";

import { useState, type FormEvent } from "react";
import { errorText } from "@/lib/api";
import { register } from "../api";
import type { RegisterResult } from "../types";

const PHONE_PATTERN = /^(0|\+84)\d{9,10}$/;

/** Mật khẩu mạnh: ≥ 8 ký tự, có chữ và số. */
export const isStrongPassword = (value: string) => value.length >= 8 && /[A-Za-z]/.test(value) && /\d/.test(value);

/** Đăng ký (UC01): tạo tài khoản rồi chờ xác thực email. */
export function useRegisterForm() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<RegisterResult | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "").trim();
    const password = String(data.get("password") ?? "");
    if (field("name").length < 2) return setError("Họ tên tối thiểu 2 ký tự.");
    if (!PHONE_PATTERN.test(field("phone"))) return setError("Số điện thoại không hợp lệ.");
    if (!isStrongPassword(password)) return setError("Mật khẩu tối thiểu 8 ký tự, gồm cả chữ và số.");
    if (password !== String(data.get("confirmPassword") ?? "")) return setError("Mật khẩu xác nhận chưa khớp.");
    setBusy(true);
    try {
      const result = await register({ name: field("name"), email: field("email"), phone: field("phone"), password });
      setResult(result);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return { error, busy, result, handleSubmit };
}
