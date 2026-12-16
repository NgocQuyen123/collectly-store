"use client";

import Link from "next/link";
import { ErrorMessage } from "@/components/feedback";
import { AuthCard } from "./components/auth-card";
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

  const description =
    step === "email"
      ? "Nhập email tài khoản để nhận mã xác minh."
      : step === "otp"
        ? `Nhập mã gồm 6 chữ số đã gửi đến ${flow.email}.`
        : step === "password"
          ? "Mã hợp lệ. Hãy tạo mật khẩu mới cho tài khoản."
          : flow.message;

  return (
    <AuthCard title={step === "done" ? "Mật khẩu đã đổi." : "Đặt lại mật khẩu."} description={description}>
        {step === "done" ? (
          <Link className="button button-primary" href="/dang-nhap" style={{ marginTop: 24 }}>
            Đăng nhập
          </Link>
        ) : (
          <form onSubmit={flow.submit}>
            {step === "email" && (
              <input
                className="input"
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
                <p className="small muted">
                  Chỉ mã mới nhất còn hiệu lực. Mã hết hạn sau 10 phút; bạn có thể gửi lại sau {flow.resendCooldown}{" "}
                  giây.
                </p>
                <button
                  className="text-link small"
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
                  className="input"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="Mật khẩu mới"
                  value={flow.password}
                  onChange={(event) => flow.setPassword(event.target.value)}
                />
                <input
                  className="input"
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

            {flow.message && <p className="small muted">{flow.message}</p>}
            {flow.error && <ErrorMessage>{flow.error}</ErrorMessage>}

            <button
              className="button button-primary button-wide"
              disabled={!flow.canSubmit || flow.busy}
            >
              {flow.busy ? "Đang xử lý…" : submitLabels[step]}
            </button>
          </form>
        )}
      {step !== "done" && (
        <p className="small muted" style={{ marginTop: 20 }}>
          Nhớ mật khẩu?{" "}
          <Link className="text-link" href="/dang-nhap">
            Quay lại đăng nhập
          </Link>
        </p>
      )}
    </AuthCard>
  );
}
