"use client";

import Link from "next/link";
import { ErrorMessage, SuccessMessage } from "@/components/feedback";
import { AuthCard } from "./components/auth-card";
import { GoogleButton } from "./components/google-button";
import { FacebookButton } from "./components/facebook-button";
import { TwoFactorForm } from "./components/two-factor-form";
import { useFacebookLogin } from "./hooks/useFacebookLogin";
import { useGoogleLogin } from "./hooks/useGoogleLogin";
import { useLoginForm } from "./hooks/useLoginForm";
import { useTwoFactorStep } from "./hooks/useTwoFactorStep";

/** Đăng nhập phía khách (UC02); tài khoản quản trị bật xác thực 2 lớp thì thêm bước nhập mã email. */
export function LoginPage() {
  const twoFactor = useTwoFactorStep();
  const form = useLoginForm(false, twoFactor.start);
  const google = useGoogleLogin(twoFactor.start);
  const facebook = useFacebookLogin(twoFactor.start);

  if (twoFactor.challenge)
    return (
      <AuthCard title="Xác thực đăng nhập." description="Nhập mã 6 số vừa gửi tới email của bạn.">
        <TwoFactorForm step={twoFactor} />
      </AuthCard>
    );

  return (
    <AuthCard
      title="Đăng nhập."
      description={
        <>
          Chưa có tài khoản?{" "}
          <Link className="text-link" href="/dang-ky">
            Tạo tài khoản ›
          </Link>
        </>
      }
    >
      <form onSubmit={form.handleSubmit}>
        <label className="field">
          <span className="field-label">Email</span>
          <input
            className="input"
            type="text"
            autoComplete="username"
            required
            autoFocus
            value={form.identifier}
            onChange={(event) => form.setIdentifier(event.target.value)}
          />
        </label>
        <label className="field">
          <span className="field-label">Mật khẩu</span>
          <input
            className="input"
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(event) => form.setPassword(event.target.value)}
          />
        </label>
        <Link className="text-link small" href="/quen-mat-khau">
          Quên mật khẩu?
        </Link>
        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
        {form.unverified && (
          <button
            type="button"
            className="button button-secondary"
            disabled={form.busy}
            onClick={() => void form.resend()}
          >
            Gửi lại email xác thực
          </button>
        )}
        {form.notice && <SuccessMessage>{form.notice}</SuccessMessage>}
        <button type="submit" className="button button-primary button-wide" disabled={form.busy}>
          {form.busy ? "Đang đăng nhập…" : "Đăng nhập"}
        </button>
        <GoogleButton onCredential={(credential) => void google.handleCredential(credential)} />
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
