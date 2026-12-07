"use client";

import Link from "next/link";
import { ErrorMessage } from "@/components/feedback";
import {
  adminInputClassName,
  adminSubmitClassName,
  customerInputClassName,
  customerSubmitClassName,
} from "../auth-styles";
import { useLoginForm } from "../hooks/useLoginForm";
import { AuthLayout } from "./auth-layout";

/** Form đăng nhập dùng cho cả khách (2 bước) và admin. */
export function LoginForm({ adminLogin = false }: { adminLogin?: boolean }) {
  const form = useLoginForm(adminLogin);
  const inputClassName = adminLogin ? adminInputClassName : customerInputClassName;
  const submitEnabled = !(form.step === "password" && !form.canSignIn);
  const submitLabel = form.busy ? "Đang xử lý…" : !adminLogin && form.step === "identifier" ? "Tiếp tục" : "Đăng nhập";

  return (
    <AuthLayout mode="login" adminLogin={adminLogin}>
      <form
        className={adminLogin ? "space-y-4 pt-5" : "mx-auto mt-9 max-w-[725px] space-y-4"}
        onSubmit={form.handleSubmit}
      >
        <input
          className={inputClassName}
          name="identifier"
          type="text"
          autoFocus={!adminLogin && form.step === "identifier"}
          autoComplete="username"
          required
          placeholder={adminLogin ? "Tên người dùng hoặc email" : "Email hoặc tên đăng nhập"}
          value={form.identifier}
          onChange={(event) => form.setIdentifier(event.target.value)}
        />

        {form.step === "password" && (
          <input
            className={inputClassName}
            name="password"
            type="password"
            autoFocus={!adminLogin}
            autoComplete="current-password"
            minLength={8}
            required
            placeholder="Mật khẩu"
            value={form.password}
            onChange={(event) => form.setPassword(event.target.value)}
          />
        )}

        {adminLogin ? (
          <div className="flex items-center justify-between text-[13px]">
            <Link className="text-[#2271b1] hover:underline" href="/forgot-password">
              Quên mật khẩu?
            </Link>
          </div>
        ) : (
          <div className="text-sm leading-relaxed text-[#424245]">
            <p>Thông tin tài khoản Collectly giúp bạn đăng nhập an toàn và truy cập hồ sơ mua sắm của mình.</p>
            <Link className="mt-5 inline-block font-medium text-blue-600 hover:underline" href="/forgot-password">
              Bạn đã quên mật khẩu? ↗
            </Link>
          </div>
        )}

        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}

        {form.canContinue && (
          <button
            className={adminLogin ? adminSubmitClassName(submitEnabled) : customerSubmitClassName(submitEnabled)}
            disabled={form.busy || !submitEnabled}
          >
            {submitLabel}
          </button>
        )}
      </form>
    </AuthLayout>
  );
}
