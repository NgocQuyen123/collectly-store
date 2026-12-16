"use client";

import { useState, type FormEvent } from "react";
import { ApiError, errorText } from "@/lib/api";
import { isStaffUser } from "@/lib/auth-storage";
import { login, resendVerification } from "../api";
import { useSaveSession } from "./useSaveSession";

/** Đăng nhập (UC02). `adminLogin`: chỉ cho tài khoản admin/nhân viên. Email chưa xác thực → cho gửi lại email. */
export function useLoginForm(adminLogin = false) {
  const onSession = useSaveSession();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [unverified, setUnverified] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setUnverified(false);
    setBusy(true);
    try {
      const session = await login(identifier, password);
      if (adminLogin && !isStaffUser(session.user)) {
        setError("Tài khoản này không có quyền truy cập trang quản trị.");
        return;
      }
      onSession(session);
    } catch (cause) {
      setUnverified(cause instanceof ApiError && cause.code === "EMAIL_NOT_VERIFIED");
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!identifier.includes("@")) return setError("Vui lòng đăng nhập bằng email để gửi lại email xác thực.");
    setBusy(true);
    try {
      const result = await resendVerification(identifier.trim());
      setNotice(result.message);
      setError("");
      setUnverified(false);
    } catch (cause) {
      setError(errorText(cause));
    } finally {
      setBusy(false);
    }
  }

  return { identifier, setIdentifier, password, setPassword, error, notice, unverified, busy, handleSubmit, resend };
}
