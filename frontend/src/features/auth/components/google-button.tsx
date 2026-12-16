"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { googleClientId } from "../google-identity";

type GoogleButtonProps = { onCredential: (credential: string) => void; text?: "signin_with" | "signup_with" };

/** Nút Google Identity Services; ẩn khi chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID. */
export function GoogleButton({ onCredential, text = "signin_with" }: GoogleButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    if (!googleClientId || !scriptReady || !buttonRef.current || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => onCredential(credential),
    });
    buttonRef.current.replaceChildren();
    window.google.accounts.id.renderButton(buttonRef.current, { theme: "outline", size: "large", width: 320, text });
  }, [scriptReady, onCredential, text]);

  if (!googleClientId) return null;
  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setScriptReady(true)} />
      <div className="auth-divider">hoặc</div>
      <div ref={buttonRef} style={{ display: "flex", justifyContent: "center", minHeight: 44 }} />
    </>
  );
}
