"use client";

import { useCallback, useState } from "react";
import { errorText } from "@/lib/api";
import { loginWithFacebook } from "../api";
import { isLoginChallenge, type LoginChallenge } from "../types";
import { CHALLENGE_ELSEWHERE } from "./useLoginForm";
import { useSaveSession } from "./useSaveSession";

/** Đăng nhập / đăng ký bằng Facebook; `onChallenge` như `useGoogleLogin`. */
export function useFacebookLogin(onChallenge?: (challenge: LoginChallenge) => void) {
  const onSession = useSaveSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const handleToken = useCallback(
    async (accessToken: string) => {
      setError("");
      setBusy(true);
      try {
        const result = await loginWithFacebook(accessToken);
        if (!isLoginChallenge(result)) onSession(result);
        else if (onChallenge) onChallenge(result);
        else setError(CHALLENGE_ELSEWHERE);
      } catch (cause) {
        setError(errorText(cause, "Không đăng nhập được bằng Facebook."));
      } finally {
        setBusy(false);
      }
    },
    [onSession, onChallenge],
  );
  return { error, busy, handleToken, setError };
}
