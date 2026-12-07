"use client";

import { useCallback, useState, type FormEvent } from "react";
import { register, registerWithGoogle } from "../api";
import { useSaveSession } from "./useSaveSession";

const errorMessage = (cause: unknown) => (cause instanceof Error ? cause.message : "Đã có lỗi xảy ra");

/** Đăng ký bằng form (họ tên, định danh, mật khẩu) hoặc bằng Google. */
export function useRegisterForm() {
  const onSession = useSaveSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const formData = new FormData(event.currentTarget);
    const field = (name: string) => String(formData.get(name) ?? "");
    const password = field("password");
    if (password !== field("confirmPassword")) {
      setError("Mật khẩu xác nhận chưa khớp.");
      return;
    }
    const name = `${field("firstName").trim()} ${field("lastName").trim()}`.trim();

    setBusy(true);
    try {
      onSession(await register(name, field("identifier"), password));
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setError("");
      setBusy(true);
      try {
        onSession(await registerWithGoogle(credential));
      } catch (cause) {
        setError(errorMessage(cause));
      } finally {
        setBusy(false);
      }
    },
    [onSession],
  );

  return { error, busy, handleSubmit, handleGoogleCredential };
}
