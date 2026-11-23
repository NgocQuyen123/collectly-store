"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent, KeyboardEvent } from "react";
import { ErrorMessage } from "@/components/feedback";
import { requestPasswordReset, resetPassword, verifyPasswordResetOtp } from "./api";

type ResetStep = "email" | "otp" | "password" | "done";
const otpLength = 6;

const inputClass = "h-[62px] w-full rounded-[14px] border border-[#a1a1a6] px-5 text-base outline-none placeholder:text-[#737378] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20";

export function ForgotPasswordForm() {
  const [step, setStep] = useState<ResetStep>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpInputs = useRef<Array<HTMLInputElement | null>>([]);

  /** Đếm ngược thời gian chờ trước khi cho phép gửi lại mã OTP. */
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => setResendCooldown((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  /** Cập nhật một hoặc nhiều chữ số, hỗ trợ cả nhập tay và tự điền OTP. */
  function updateOtp(index: number, value: string) {
    const digits = value.replace(/\D/g, "").slice(0, otpLength - index);
    const nextCode = code.split("");

    if (digits.length === 0) {
      nextCode[index] = "";
    } else {
      for (let offset = 0; offset < digits.length; offset += 1) {
        nextCode[index + offset] = digits[offset];
      }
    }

    const updatedCode = Array.from({ length: otpLength }, (_, position) => nextCode[position] ?? "").join("");
    setCode(updatedCode);
    if (digits.length > 0) {
      otpInputs.current[Math.min(index + digits.length, otpLength - 1)]?.focus();
    }
  }

  /** Chuyển con trỏ giữa các ô OTP bằng phím mũi tên và Backspace. */
  function handleOtpKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !code[index] && index > 0) {
      otpInputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      otpInputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < otpLength - 1) {
      otpInputs.current[index + 1]?.focus();
    }
  }

  /** Phân phối mã được dán vào các ô bắt đầu từ vị trí đang chọn. */
  function handleOtpPaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    const pastedDigits = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pastedDigits) return;
    event.preventDefault();
    updateOtp(index, pastedDigits);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (step === "email") {
        const result = await requestPasswordReset(email.trim());
        setMessage(result.message);
        setResendCooldown(60);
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
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể xử lý yêu cầu. Vui lòng thử lại.");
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
      setResendCooldown(60);
      otpInputs.current[0]?.focus();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể gửi lại mã lúc này.");
    } finally {
      setBusy(false);
    }
  }

  const canSubmit = step === "email" ? email.trim().length > 0
    : step === "otp" ? /^\d{6}$/.test(code)
      : step === "password" ? password.length >= 8 && confirmation.length >= 8
        : false;

  return (
    <main className="min-h-screen flex-1 bg-white px-5 pb-20 pt-12 font-[Arial,sans-serif] text-[#1d1d1f] sm:pt-14">
      <div className="mx-auto w-full max-w-[725px]">
        <section className="text-center">
          <h1 className="mt-4 text-3xl font-semibold tracking-[-1.8px]">{step === "done" ? "Mật khẩu đã đổi" : "Đặt lại mật khẩu"}</h1>
          <p className="mt-5 text-base leading-relaxed text-[#424245] sm:text-lg">
            {step === "email" && "Nhập email tài khoản để nhận mã xác minh."}
            {step === "otp" && `Nhập mã gồm 6 chữ số đã gửi đến ${email}.`}
            {step === "password" && "Mã hợp lệ. Hãy tạo mật khẩu mới cho tài khoản."}
            {step === "done" && message}
          </p>
          {step !== "done" && <p className="mt-2 text-sm text-[#424245]">Nhớ mật khẩu? <Link className="font-medium text-blue-600 hover:underline" href="/login">Quay lại đăng nhập ↗</Link></p>}
        </section>

        {step !== "done" ? <form className="mx-auto mt-9 max-w-[725px] space-y-4" onSubmit={submit}>
          {step === "email" && <input className={inputClass} type="email" autoComplete="email" required placeholder="Email" value={email} onChange={(event) => setEmail(event.target.value)} />}
          {step === "otp" && <>
            <div className="flex justify-center gap-2.5 sm:gap-3" role="group" aria-label="Mã xác minh gồm 6 chữ số">
              {Array.from({ length: otpLength }, (_, index) => (
                <input
                  key={index}
                  ref={(element) => { otpInputs.current[index] = element; }}
                  className="size-12 rounded-xl border border-[#a1a1a6] bg-white text-center text-xl font-semibold text-[#1d1d1f] outline-none transition focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 sm:size-14 sm:text-2xl"
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  pattern="[0-9]"
                  maxLength={1}
                  aria-label={`Chữ số thứ ${index + 1} của mã xác minh`}
                  value={code[index] ?? ""}
                  disabled={busy}
                  onChange={(event) => updateOtp(index, event.target.value)}
                  onKeyDown={(event) => handleOtpKeyDown(index, event)}
                  onPaste={(event) => handleOtpPaste(index, event)}
                />
              ))}
            </div>
            <p className="text-xs leading-relaxed text-[#6e6e73]">
              Chỉ mã mới nhất còn hiệu lực. Mã hết hạn sau 10 phút; bạn có thể gửi lại sau {resendCooldown} giây.
            </p>
            <button className="text-sm font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50" type="button" disabled={busy || resendCooldown > 0} onClick={resendCode}>
              {resendCooldown > 0 ? `Gửi lại mã (${resendCooldown}s)` : "Gửi lại mã"}
            </button>
          </>}
          {step === "password" && <>
            <input className={inputClass} type="password" autoComplete="new-password" minLength={8} required placeholder="Mật khẩu mới" value={password} onChange={(event) => setPassword(event.target.value)} />
            <input className={inputClass} type="password" autoComplete="new-password" minLength={8} required placeholder="Xác nhận mật khẩu mới" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
          </>}
          {message && <p className="text-sm leading-relaxed text-[#424245]">{message}</p>}
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button className={`flex h-[54px] w-full items-center justify-center rounded-[14px] px-5 text-base font-semibold text-white transition-colors disabled:cursor-not-allowed ${canSubmit && !busy ? "bg-[#0071e3] hover:bg-[#005bb5]" : "bg-[#9bc9f5]"}`} disabled={!canSubmit || busy}>
            {busy ? "Đang xử lý…" : step === "email" ? "Gửi mã xác minh" : step === "otp" ? "Xác minh mã" : "Đặt mật khẩu mới"}
          </button>
        </form> : <div className="mt-9 text-center"><Link className="font-medium text-blue-600 hover:underline" href="/login">Đăng nhập ↗</Link></div>}
      </div>
    </main>
  );
}
