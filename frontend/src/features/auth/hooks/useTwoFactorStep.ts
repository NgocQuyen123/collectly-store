"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { resendLoginCode, verifyLoginCode } from "../api";
import { isCompleteOtp } from "../otp";
import type { LoginChallenge } from "../types";
import { useCountdown } from "./useCountdown";
import { useSaveSession } from "./useSaveSession";

/** Khớp thời gian chờ gửi lại mã ở backend. */
const RESEND_WAIT_SECONDS = 60;

const sentText = (email: string, expiresInSeconds: number) =>
  `Đã gửi mã 6 số tới ${email}. Mã có hiệu lực ${Math.round(expiresInSeconds / 60)} phút.`;

/**
 * Bước nhập mã khi đăng nhập tài khoản quản trị/nhân viên (bật "Xác thực 2 lớp" trong Cài đặt chung).
 * Dùng chung cho đăng nhập bằng mật khẩu, Google, Facebook. Nhập đủ 6 số thì tự gửi.
 */
export function useTwoFactorStep() {
  const onSession = useSaveSession();
  const [challenge, setChallenge] = useState<LoginChallenge | null>(null);
  const [code, setCode] = useState("");
  /** Tăng mỗi lần nhập sai / gửi lại để dựng lại ô nhập (xoá mã, focus ô đầu). */
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const countdown = useCountdown();

  async function verify(value = code) {
    if (!challenge || busy) return;
    if (!isCompleteOtp(value)) {
      setError("Vui lòng nhập đủ 6 chữ số.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      onSession(await verifyLoginCode(challenge.challengeId, value));
    } catch (cause) {
      setError(errorText(cause, "Mã đăng nhập không đúng."));
      setCode("");
      setAttempt((current) => current + 1);
    } finally {
      setBusy(false);
    }
  }

  return {
    challenge,
    code,
    attempt,
    busy,
    error,
    notice,
    resendIn: countdown.seconds,
    verify,
    change(value: string) {
      setCode(value);
      if (isCompleteOtp(value)) void verify(value);
    },
    start(next: LoginChallenge) {
      setChallenge(next);
      setCode("");
      setError("");
      setNotice(sentText(next.email, next.expiresInSeconds));
      countdown.start(RESEND_WAIT_SECONDS);
    },
    /** Quay lại form đăng nhập (mã hết hạn / sai quá 5 lần phải đăng nhập lại). */
    cancel() {
      setChallenge(null);
      setCode("");
      setError("");
      setNotice("");
    },
    async resend() {
      if (!challenge) return;
      setBusy(true);
      setError("");
      try {
        const sent = await resendLoginCode(challenge.challengeId);
        setNotice(sentText(sent.email, sent.expiresInSeconds));
        setCode("");
        setAttempt((current) => current + 1);
        countdown.start(RESEND_WAIT_SECONDS);
      } catch (cause) {
        setError(errorText(cause, "Không gửi lại được mã."));
      } finally {
        setBusy(false);
      }
    },
  };
}

export type TwoFactorStep = ReturnType<typeof useTwoFactorStep>;
