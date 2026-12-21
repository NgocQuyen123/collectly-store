"use client";

import { adminInputClassName, adminSubmitClassName } from "../auth-styles";
import type { TwoFactorStep } from "../hooks/useTwoFactorStep";
import { isCompleteOtp, OTP_LENGTH } from "../otp";

/** Bước nhập mã đăng nhập 6 số trên trang đăng nhập quản trị (giao diện WordPress). */
export function AdminTwoFactorForm({ step }: { step: TwoFactorStep }) {
  const ready = isCompleteOtp(step.code) && !step.busy;
  return (
    <form
      className="space-y-4 border border-[#c3c4c7] bg-white px-6 py-6 shadow-[0_1px_3px_rgba(0,0,0,0.04)]"
      onSubmit={(event) => {
        event.preventDefault();
        void step.verify();
      }}
    >
      <p className="text-[13px] text-[#50575e]">{step.notice}</p>
      <label className="block text-[14px]">
        Mã đăng nhập
        <input
          key={step.attempt}
          className={`${adminInputClassName} mt-1 text-center font-mono text-[18px] tracking-[0.4em]`}
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          maxLength={OTP_LENGTH}
          disabled={step.busy}
          value={step.code}
          onChange={(event) => step.change(event.target.value.replace(/\D/g, "").slice(0, OTP_LENGTH))}
        />
      </label>
      {step.error && (
        <p role="alert" className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2 text-[13px]">
          {step.error}
        </p>
      )}
      <button className={adminSubmitClassName(ready)} disabled={!ready}>
        {step.busy ? "Đang kiểm tra…" : "Xác nhận"}
      </button>
      <div className="flex items-center justify-between text-[13px]">
        <button
          type="button"
          className="cursor-pointer text-[#2271b1] hover:underline disabled:cursor-not-allowed disabled:text-[#8c8f94] disabled:no-underline"
          disabled={step.busy || step.resendIn > 0}
          onClick={() => void step.resend()}
        >
          {step.resendIn > 0 ? `Gửi lại mã (${step.resendIn}s)` : "Gửi lại mã"}
        </button>
        <button type="button" className="cursor-pointer text-[#50575e] hover:text-[#2271b1]" onClick={step.cancel}>
          ← Đăng nhập lại
        </button>
      </div>
    </form>
  );
}
