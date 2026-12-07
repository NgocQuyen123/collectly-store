"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import "../google-identity";

type GoogleSignupButtonProps = {
  clientId: string;
  onCredential: (credential: string) => void;
};

/** Tải Google Identity Services rồi vẽ nút "Đăng ký với Google". */
export function GoogleSignupButton({ clientId, onCredential }: GoogleSignupButtonProps) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    if (!scriptReady || !buttonRef.current || !window.google) return;

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: ({ credential }) => onCredential(credential),
    });
    buttonRef.current.replaceChildren();
    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      width: 350,
      text: "signup_with",
    });
  }, [scriptReady, clientId, onCredential]);

  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div className="flex min-h-10 justify-center" ref={buttonRef} />
    </>
  );
}
