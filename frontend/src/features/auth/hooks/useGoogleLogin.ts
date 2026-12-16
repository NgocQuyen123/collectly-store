"use client";

import { useCallback, useState } from "react";
import { errorText } from "@/lib/api";
import { loginWithGoogle } from "../api";
import { useSaveSession } from "./useSaveSession";

/** Đăng nhập / đăng ký bằng Google (UC01 1a, UC02). */
export function useGoogleLogin() {
  const onSession = useSaveSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const handleCredential = useCallback(
    async (credential: string) => {
      setError("");
      setBusy(true);
      try {
        onSession(await loginWithGoogle(credential));
      } catch (cause) {
        setError(errorText(cause, "Không đăng nhập được bằng Google."));
      } finally {
        setBusy(false);
      }
    },
    [onSession],
  );
  return { error, busy, handleCredential };
}
