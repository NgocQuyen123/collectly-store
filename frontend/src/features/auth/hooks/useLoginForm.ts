"use client";

import { useState, type FormEvent } from "react";
import { login } from "../api";
import { useSaveSession } from "./useSaveSession";

type LoginStep = "identifier" | "password";

const errorMessage = (cause: unknown) => (cause instanceof Error ? cause.message : "Đã có lỗi xảy ra");

/**
 * Đăng nhập hai bước (khách): nhập định danh → nhập mật khẩu.
 * Trang admin bỏ qua bước 1 và chặn tài khoản không có role admin.
 */
export function useLoginForm(adminLogin: boolean) {
  const initialStep: LoginStep = adminLogin ? "password" : "identifier";
  const onSession = useSaveSession(adminLogin ? "/admin/dashboard" : "/users");
  const [step, setStep] = useState<LoginStep>(initialStep);
  const [identifier, setIdentifierState] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  /** Xoá trắng định danh thì quay lại bước đầu. */
  function setIdentifier(value: string) {
    setIdentifierState(value);
    if (!value.trim()) {
      setStep(initialStep);
      setPassword("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (step === "identifier") {
      if (identifier.trim()) setStep("password");
      return;
    }

    setBusy(true);
    try {
      const session = await login(identifier, password);
      if (adminLogin && session.user.role !== "admin") {
        setError("Tài khoản này không có quyền quản trị.");
        return;
      }
      onSession(session);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return {
    step,
    identifier,
    setIdentifier,
    password,
    setPassword,
    error,
    busy,
    canContinue: Boolean(identifier.trim()),
    canSignIn: Boolean(password.trim()),
    handleSubmit,
  };
}
