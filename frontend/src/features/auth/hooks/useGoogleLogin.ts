"use client";

import { useCallback, useState } from "react";
import { errorText } from "@/lib/api";
import { loginWithGoogle } from "../api";
import { isLoginChallenge, type LoginChallenge } from "../types";
import { CHALLENGE_ELSEWHERE } from "./useLoginForm";
import { useSaveSession } from "./useSaveSession";

/**
 * Đăng nhập / đăng ký bằng Google (UC01 1a, UC02).
 * `onChallenge`: tài khoản quản trị cần nhập mã email (trang không có bước nhập mã thì báo đăng nhập ở trang Đăng nhập).
 */
export function useGoogleLogin(onChallenge?: (challenge: LoginChallenge) => void) {
  const onSession = useSaveSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const handleCredential = useCallback(
    async (credential: string) => {
      setError("");
      setBusy(true);
      try {
        const result = await loginWithGoogle(credential);
        if (!isLoginChallenge(result)) onSession(result);
        else if (onChallenge) onChallenge(result);
        else setError(CHALLENGE_ELSEWHERE);
      } catch (cause) {
        setError(errorText(cause, "Không đăng nhập được bằng Google."));
      } finally {
        setBusy(false);
      }
    },
    [onSession, onChallenge],
  );
  return { error, busy, handleCredential };
}
