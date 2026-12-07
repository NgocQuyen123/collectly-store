"use client";

import Link from "next/link";
import { ErrorMessage } from "@/components/feedback";
import { authLinkClassName, customerInputClassName, customerSubmitClassName } from "./auth-styles";
import { OtpInput } from "./components/otp-input";
import { useForgotPassword, type ResetStep } from "./hooks/useForgotPassword";

const submitLabels: Record<Exclude<ResetStep, "done">, string> = {
  email: "Gửi mã xác minh",
  otp: "Xác minh mã",
  password: "Đặt mật khẩu mới",
};

/** Trang quên mật khẩu; state và gọi API nằm trong `useForgotPassword`. */
export function ForgotPasswordForm() {
  const flow = useForgotPassword();
  const { step } = flow;

  return (
    <main className="min-h-screen flex-1 bg-white px-5 pb-20 pt-12 font-[Arial,sans-serif] text-[#1d1d1f] sm:pt-14">
      <div className="mx-auto w-full max-w-[725px]">
        <section className="text-center">
          <h1 className="mt-4 text-3xl font-semibold tracking-[-1.8px]">
            {step === "done" ? "Mật khẩu đã đổi" : "Đặt lại mật khẩu"}
          </h1>
          <p className="mt-5 text-base leading-relaxed text-[#424245] sm:text-lg">
            {step === "email" && "Nhập email tài khoản để nhận mã xác minh."}
            {step === "otp" && `Nhập mã gồm 6 chữ số đã gửi đến ${flow.email}.`}
            {step === "password" && "Mã hợp lệ. Hãy tạo mật khẩu mới cho tài khoản."}
            {step === "done" && flow.message}
          </p>
          {step !== "done" && (
            <p className="mt-2 text-sm text-[#424245]">
              Nhớ mật khẩu?{" "}
              <Link className={authLinkClassName} href="/login">
                Quay lại đăng nhập ↗
              </Link>
            </p>
          )}
        </section>

        {step === "done" ? (
          <div className="mt-9 text-center">
            <Link className={authLinkClassName} href="/login">
              Đăng nhập ↗
            </Link>
          </div>
        ) : (
          <form className="mx-auto mt-9 max-w-[725px] space-y-4" onSubmit={flow.submit}>
            {step === "email" && (
              <input
                className={customerInputClassName}
                type="email"
                autoComplete="email"
                required
                placeholder="Email"
                value={flow.email}
                onChange={(event) => flow.setEmail(event.target.value)}
              />
            )}

            {step === "otp" && (
              <>
                <OtpInput
                  key={flow.otpResetCount}
                  value={flow.code}
                  disabled={flow.busy}
                  autoFocus={flow.otpResetCount > 0}
                  onChange={flow.setCode}
                />
                <p className="text-xs leading-relaxed text-[#6e6e73]">
                  Chỉ mã mới nhất còn hiệu lực. Mã hết hạn sau 10 phút; bạn có thể gửi lại sau {flow.resendCooldown}{" "}
                  giây.
                </p>
                <button
                  className="text-sm font-medium text-blue-600 hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                  type="button"
                  disabled={flow.busy || flow.resendCooldown > 0}
                  onClick={() => void flow.resendCode()}
                >
                  {flow.resendCooldown > 0 ? `Gửi lại mã (${flow.resendCooldown}s)` : "Gửi lại mã"}
                </button>
              </>
            )}

            {step === "password" && (
              <>
                <input
                  className={customerInputClassName}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="Mật khẩu mới"
                  value={flow.password}
                  onChange={(event) => flow.setPassword(event.target.value)}
                />
                <input
                  className={customerInputClassName}
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="Xác nhận mật khẩu mới"
                  value={flow.confirmation}
                  onChange={(event) => flow.setConfirmation(event.target.value)}
                />
              </>
            )}

            {flow.message && <p className="text-sm leading-relaxed text-[#424245]">{flow.message}</p>}
            {flow.error && <ErrorMessage>{flow.error}</ErrorMessage>}

            <button
              className={customerSubmitClassName(flow.canSubmit && !flow.busy)}
              disabled={!flow.canSubmit || flow.busy}
            >
              {flow.busy ? "Đang xử lý…" : submitLabels[step]}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
