"use client";

import Link from "next/link";
import { ErrorMessage, LoadingMessage, SuccessMessage } from "@/components/feedback";
import { AuthCard } from "./components/auth-card";
import { useVerifyEmail } from "./hooks/useVerifyEmail";

/** Trang mở từ liên kết xác thực email. */
export function VerifyEmailPage() {
  const { token, message, error } = useVerifyEmail();
  return (
    <AuthCard title="Xác thực email.">
      <div className="stack" style={{ marginTop: 24 }}>
        {!token && <ErrorMessage>Liên kết xác thực không hợp lệ.</ErrorMessage>}
        {token && !message && !error && <LoadingMessage label="Đang xác thực…" />}
        {message && <SuccessMessage>{message}</SuccessMessage>}
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {(message || error) && (
          <Link className="button button-primary" href="/dang-nhap">
            Đăng nhập
          </Link>
        )}
      </div>
    </AuthCard>
  );
}
