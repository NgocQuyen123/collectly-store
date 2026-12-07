"use client";

import { useState, type FormEvent } from "react";
import { requestPasswordReset, resetPassword, verifyPasswordResetOtp } from "../api";
import { isCompleteOtp } from "../otp";
import { useCountdown } from "./useCountdown";

export type ResetStep = "email" | "otp" | "password" | "done";

const RESEND_COOLDOWN_SECONDS = 60;

/** Luồng quên mật khẩu: email → OTP → mật khẩu mới → hoàn tất. */
export function useForgotPassword() {
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  /** Tăng mỗi lần gửi lại mã để dựng lại ô OTP (xoá trắng + focus ô đầu). */
  const [otpResetCount, setOtpResetCount] = useState(0);
  const cooldown = useCountdown();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (step === "email") {
        const result = await requestPasswordReset(email.trim());
        setMessage(result.message);
        cooldown.start(RESEND_COOLDOWN_SECONDS);
        setStep("otp");
      } else if (step === "otp") {
        await verifyPasswordResetOtp(email.trim(), code.trim());
        setStep("password");
      } else if (step === "password") {
        if (password !== confirmation) {
          setError("Mật khẩu xác nhận chưa khớp.");
          return;
        }
        const result = await resetPassword(email.trim(), code.trim(), password);
        setMessage(result.message);
        setStep("done");
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xử lý yêu cầu. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  async function resendCode() {
    setBusy(true);
    setError("");
    try {
      const result = await requestPasswordReset(email.trim());
      setMessage(result.message);
      setCode("");
      setOtpResetCount((count) => count + 1);
      cooldown.start(RESEND_COOLDOWN_SECONDS);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể gửi lại mã lúc này.");
    } finally {
      setBusy(false);
    }
  }

  const canSubmit =
    step === "email"
      ? email.trim().length > 0
      : step === "otp"
        ? isCompleteOtp(code)
        : step === "password"
          ? password.length >= 8 && confirmation.length >= 8
          : false;

  return {
    step,
    email,
    setEmail,
    code,
    setCode,
    password,
    setPassword,
    confirmation,
    setConfirmation,
    error,
    message,
    busy,
    canSubmit,
    resendCooldown: cooldown.seconds,
    otpResetCount,
    submit,
    resendCode,
  };
}
