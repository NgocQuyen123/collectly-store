"use client";

import Link from "next/link";
import { ErrorMessage } from "@/components/feedback";
import { AuthCard } from "./components/auth-card";
import { GoogleButton } from "./components/google-button";
import { FacebookButton } from "./components/facebook-button";
import { useFacebookLogin } from "./hooks/useFacebookLogin";
import { useGoogleLogin } from "./hooks/useGoogleLogin";
import { useRegisterForm } from "./hooks/useRegisterForm";

/** Đăng ký tài khoản (UC01): sau khi gửi, khách cần bấm liên kết xác thực trong email. */
export function RegisterPage() {
  const form = useRegisterForm();
  const google = useGoogleLogin();
  const facebook = useFacebookLogin();

  if (form.result)
    return (
      <AuthCard title={form.result.verificationEmailSent ? "Kiểm tra email của bạn." : "Tài khoản đã được tạo."}>
        {form.result.verificationEmailSent ? (
          <p>
            Chúng tôi đã gửi liên kết xác thực tới <strong>{form.result.email}</strong>. Bấm vào liên kết trong 24 giờ
            để kích hoạt tài khoản. Nếu chưa thấy thư, hãy kiểm tra thư mục thư rác.
          </p>
        ) : (
          <ErrorMessage>{form.result.message}</ErrorMessage>
        )}
        {!form.result.verificationEmailSent && (
          <p>
            Đăng nhập bằng email <strong>{form.result.email}</strong> và mật khẩu vừa tạo, sau đó chọn{" "}
            <strong>Gửi lại email xác thực</strong>. Bạn không cần đăng ký lại.
          </p>
        )}
        <Link className="button button-primary" href="/dang-nhap">
          Đến trang đăng nhập
        </Link>
      </AuthCard>
    );

  return (
    <AuthCard
      title="Tạo tài khoản."
      description={
        <>
          Đã có tài khoản?{" "}
          <Link className="text-link" href="/dang-nhap">
            Đăng nhập ›
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit}>
        <label className="field">
          <span className="field-label">Họ và tên</span>
          <input className="input" name="name" autoComplete="name" required maxLength={120} />
        </label>
        <label className="field">
          <span className="field-label">Email</span>
          <input className="input" name="email" type="email" autoComplete="email" required />
        </label>
        <label className="field">
          <span className="field-label">Số điện thoại</span>
          <input className="input" name="phone" inputMode="tel" autoComplete="tel" required maxLength={13} />
        </label>
        <label className="field">
          <span className="field-label">Mật khẩu</span>
          <input className="input" name="password" type="password" autoComplete="new-password" required minLength={8} />
          <span className="field-hint">Tối thiểu 8 ký tự, gồm cả chữ và số.</span>
        </label>
        <label className="field">
          <span className="field-label">Nhập lại mật khẩu</span>
          <input className="input" name="confirmPassword" type="password" autoComplete="new-password" required />
        </label>
        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
        <button type="submit" className="button button-primary button-wide" disabled={form.busy}>
          {form.busy ? "Đang tạo tài khoản…" : "Tạo tài khoản"}
        </button>
        <GoogleButton text="signup_with" onCredential={(credential) => void google.handleCredential(credential)} />
        {google.error && <ErrorMessage>{google.error}</ErrorMessage>}
        <FacebookButton
          busy={facebook.busy}
          onToken={(token) => void facebook.handleToken(token)}
          onError={facebook.setError}
        />
        {facebook.error && <ErrorMessage>{facebook.error}</ErrorMessage>}
      </form>
    </AuthCard>
  );
}
