"use client";

import { ErrorMessage, SuccessMessage } from "@/components/feedback";
import { useChangePassword } from "./hooks/useChangePassword";

/** Đổi mật khẩu trong trang tài khoản (UC05). */
export function ChangePasswordPage() {
  const { message, busy, handleSubmit } = useChangePassword();
  return (
    <div className="stack">
      <h1>Đổi mật khẩu</h1>
      <form className="card card-padded stack" onSubmit={handleSubmit} style={{ maxWidth: 480 }}>
        <label className="field">
          <span className="field-label">Mật khẩu hiện tại</span>
          <input className="input" name="currentPassword" type="password" autoComplete="current-password" required />
        </label>
        <label className="field">
          <span className="field-label">Mật khẩu mới</span>
          <input
            className="input"
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
          />
          <span className="field-hint">Tối thiểu 8 ký tự, gồm cả chữ và số.</span>
        </label>
        <label className="field">
          <span className="field-label">Nhập lại mật khẩu mới</span>
          <input className="input" name="confirmPassword" type="password" autoComplete="new-password" required />
        </label>
        {message?.type === "success" && <SuccessMessage>{message.text}</SuccessMessage>}
        {message?.type === "error" && <ErrorMessage>{message.text}</ErrorMessage>}
        <div>
          <button type="submit" className="button button-primary" disabled={busy}>
            {busy ? "Đang lưu…" : "Đổi mật khẩu"}
          </button>
        </div>
      </form>
    </div>
  );
}
