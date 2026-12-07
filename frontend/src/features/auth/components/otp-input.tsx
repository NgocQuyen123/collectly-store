"use client";

import { useRef, type ClipboardEvent, type KeyboardEvent } from "react";
import { fillOtp, OTP_LENGTH } from "../otp";

type OtpInputProps = {
  value: string;
  disabled?: boolean;
  /** Focus ô đầu tiên khi mount (dùng kèm `key` để dựng lại sau khi gửi lại mã). */
  autoFocus?: boolean;
  onChange: (code: string) => void;
};

/** 6 ô nhập OTP: tự nhảy ô, hỗ trợ dán, mũi tên trái/phải, Backspace lùi ô. */
export function OtpInput({ value, disabled = false, autoFocus = false, onChange }: OtpInputProps) {
  const inputs = useRef<Array<HTMLInputElement | null>>([]);
  const focus = (index: number) => inputs.current[index]?.focus();

  function update(index: number, raw: string) {
    const result = fillOtp(value, index, raw);
    onChange(result.code);
    if (result.focusIndex !== null) focus(result.focusIndex);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !value[index] && index > 0) focus(index - 1);
    else if (event.key === "ArrowLeft" && index > 0) focus(index - 1);
    else if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) focus(index + 1);
  }

  function handlePaste(index: number, event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    event.preventDefault();
    update(index, pasted);
  }

  return (
    <div className="flex justify-center gap-2.5 sm:gap-3" role="group" aria-label="Mã xác minh gồm 6 chữ số">
      {Array.from({ length: OTP_LENGTH }, (_, index) => (
        <input
          key={index}
          ref={(element) => {
            inputs.current[index] = element;
          }}
          className="size-12 rounded-xl border border-[#a1a1a6] bg-white text-center text-xl font-semibold text-[#1d1d1f] outline-none transition focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20 sm:size-14 sm:text-2xl"
          type="text"
          inputMode="numeric"
          autoComplete={index === 0 ? "one-time-code" : "off"}
          autoFocus={autoFocus && index === 0}
          pattern="[0-9]"
          maxLength={1}
          aria-label={`Chữ số thứ ${index + 1} của mã xác minh`}
          value={value[index] ?? ""}
          disabled={disabled}
          onChange={(event) => update(index, event.target.value)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onPaste={(event) => handlePaste(index, event)}
        />
      ))}
    </div>
  );
}
