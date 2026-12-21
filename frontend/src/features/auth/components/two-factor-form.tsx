"use client";

import { ErrorMessage } from "@/components/feedback";
import type { TwoFactorStep } from "../hooks/useTwoFactorStep";
import { OtpInput } from "./otp-input";

/** Bước nhập mã đăng nhập 6 số trên trang Đăng nhập phía khách (tài khoản quản trị/nhân viên). */
export function TwoFactorForm({ step }: { step: TwoFactorStep }) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void step.verify();
      }}
    >
      <p className="small muted">{step.notice}</p>
      <OtpInput key={step.attempt} value={step.code} disabled={step.busy} autoFocus onChange={step.change} />
      {step.error && <ErrorMessage>{step.error}</ErrorMessage>}
      <button type="submit" className="button button-primary button-wide" disabled={step.busy}>
        {step.busy ? "Đang kiểm tra…" : "Xác nhận"}
      </button>
      <div className="row-between">
        <button
          type="button"
          className="text-link small"
          disabled={step.busy || step.resendIn > 0}
          onClick={() => void step.resend()}
        >
          {step.resendIn > 0 ? `Gửi lại mã (${step.resendIn}s)` : "Gửi lại mã"}
        </button>
        <button type="button" className="text-link small" onClick={step.cancel}>
          ‹ Đăng nhập lại
        </button>
      </div>
    </form>
  );
}
