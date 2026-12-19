"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { googleClientId } from "../google-identity";
import { GoogleIcon } from "./social-icons";

type GoogleButtonProps = { onCredential: (credential: string) => void; text?: "signin_with" | "signup_with" };

/** Nút Google Identity Services; chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID thì hiện nút báo "chưa cấu hình". */
export function GoogleButton({ onCredential, text = "signin_with" }: GoogleButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!googleClientId || !scriptReady || !buttonRef.current || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => onCredential(credential),
    });
    buttonRef.current.replaceChildren();
    window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", width: 320, text });
  }, [scriptReady, onCredential, text]);

  if (!googleClientId)
    return (
      <>
        <div className="auth-divider">hoặc</div>
        <button
          type="button"
          className="button button-secondary button-wide button-social"
          onClick={() => setMissing(true)}
        >
          <GoogleIcon />
          Tiếp tục với Google
        </button>
        {missing && <p className="muted small">Đăng nhập Google chưa được cấu hình.</p>}
      </>
    );
  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div className="auth-divider">hoặc</div>
      <div ref={buttonRef} style={{ display: "flex", justifyContent: "center", minHeight: 44 }} />
    </>
  );
}
