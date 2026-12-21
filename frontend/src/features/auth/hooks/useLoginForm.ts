"use client";

import { useState, type FormEvent } from "react";
import { ApiError, errorText } from "@/lib/api";
import { isStaffUser } from "@/lib/auth-storage";
import { login, resendVerification } from "../api";
import { isLoginChallenge, type LoginChallenge } from "../types";
import { useSaveSession } from "./useSaveSession";

/** Trang không có bước nhập mã (vd đăng ký bằng Google) mà tài khoản lại cần xác thực 2 lớp. */
export const CHALLENGE_ELSEWHERE =
  "Tài khoản quản trị cần nhập mã xác thực gửi qua email. Vui lòng đăng nhập tại trang Đăng nhập.";

/**
 * Đăng nhập (UC02). `adminLogin`: chỉ cho tài khoản admin/nhân viên. Email chưa xác thực → cho gửi lại email.
 * Tài khoản quản trị khi bật xác thực 2 lớp → `onChallenge` (chuyển sang bước nhập mã).
 */
export function useLoginForm(adminLogin = false, onChallenge?: (challenge: LoginChallenge) => void) {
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
      const result = await login(identifier, password);
      if (isLoginChallenge(result)) {
        if (onChallenge) onChallenge(result);
        else setError(CHALLENGE_ELSEWHERE);
        return;
      }
      if (adminLogin && !isStaffUser(result.user)) {
        setError("Tài khoản này không có quyền truy cập trang quản trị.");
        return;
      }
      onSession(result);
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
