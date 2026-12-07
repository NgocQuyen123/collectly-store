"use client";

import { ErrorMessage } from "@/components/feedback";
import { customerInputClassName } from "../auth-styles";
import { googleClientId } from "../google-identity";
import { useRegisterForm } from "../hooks/useRegisterForm";
import { AuthLayout } from "./auth-layout";
import { GoogleSignupButton } from "./google-signup-button";

const nameInputClassName = `${customerInputClassName} focus:border-[#526e98] focus:ring-[#526e98]/20`;

/** Form đăng ký tài khoản khách, kèm đăng ký bằng Google nếu đã cấu hình client id. */
export function RegisterForm() {
  const { error, busy, handleSubmit, handleGoogleCredential } = useRegisterForm();

  return (
    <AuthLayout mode="register">
      <form className="mx-auto mt-9 max-w-[725px] space-y-4" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input className={nameInputClassName} name="firstName" autoComplete="given-name" required placeholder="Tên" />
          <input className={nameInputClassName} name="lastName" autoComplete="family-name" required placeholder="Họ" />
        </div>

        <input
          className={customerInputClassName}
          name="identifier"
          type="text"
          autoComplete="username"
          required
          placeholder="Email hoặc tên đăng nhập"
        />
        <input
          className={customerInputClassName}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          placeholder="Mật khẩu"
        />
        <input
          className={customerInputClassName}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          placeholder="Xác nhận mật khẩu"
        />

        {error && <ErrorMessage>{error}</ErrorMessage>}

        <button
          className="flex h-[54px] w-full items-center justify-center rounded-[14px] bg-[#0071e3] px-5 text-base font-semibold text-white transition-colors hover:bg-[#005bb5] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={busy}
        >
          {busy ? "Đang xử lý…" : "Tạo tài khoản"}
        </button>

        {googleClientId && (
          <>
            <div className="flex items-center gap-4 py-2 text-sm text-[#6e6e73]">
              <span className="h-px flex-1 bg-[#d2d2d7]" />
              hoặc đăng ký với
              <span className="h-px flex-1 bg-[#d2d2d7]" />
            </div>
            <GoogleSignupButton clientId={googleClientId} onCredential={handleGoogleCredential} />
          </>
        )}
      </form>
    </AuthLayout>
  );
}
