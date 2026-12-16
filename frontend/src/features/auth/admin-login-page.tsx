"use client";

import Link from "next/link";
import { adminInputClassName, adminSubmitClassName } from "./auth-styles";
import { useLoginForm } from "./hooks/useLoginForm";

/** Đăng nhập trang quản trị, giao diện kiểu WordPress (wp-login). Chỉ admin/nhân viên. */
export function AdminLoginPage() {
  const form = useLoginForm(true);
  const canSubmit = !!form.identifier.trim() && !!form.password;
  return (
    <main className="admin-root flex min-h-screen flex-1 items-center justify-center bg-[#f0f0f1] px-5 py-10 text-[#1d2327]">
      <div className="w-full max-w-[340px]">
        <div className="mb-6 text-center text-[26px] font-semibold tracking-tight">
          Collectly <span className="font-normal text-[#2271b1]">Admin</span>
        </div>
        <form
          className="space-y-4 border border-[#c3c4c7] bg-white px-6 py-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
          onSubmit={form.handleSubmit}
        >
          <label className="block text-[14px]">
            Tên người dùng hoặc email
            <input
              className={`${adminInputClassName} mt-1`}
              autoComplete="username"
              autoFocus
              required
              value={form.identifier}
              onChange={(event) => form.setIdentifier(event.target.value)}
            />
          </label>
          <label className="block text-[14px]">
            Mật khẩu
            <input
              className={`${adminInputClassName} mt-1`}
              type="password"
              autoComplete="current-password"
              required
              value={form.password}
              onChange={(event) => form.setPassword(event.target.value)}
            />
          </label>
          {form.error && (
            <p role="alert" className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2 text-[13px]">
              {form.error}
            </p>
          )}
          <button className={adminSubmitClassName(canSubmit && !form.busy)} disabled={!canSubmit || form.busy}>
            {form.busy ? "Đang đăng nhập…" : "Đăng nhập"}
          </button>
        </form>
        <div className="mt-4 space-y-2 px-6 text-[13px]">
          <Link className="block text-[#50575e] hover:text-[#2271b1]" href="/quen-mat-khau">
            Quên mật khẩu?
          </Link>
          <Link className="block text-[#50575e] hover:text-[#2271b1]" href="/">
            ← Về Collectly Store
          </Link>
        </div>
      </div>
    </main>
  );
}
