"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { googleClientId } from "../google-identity";
import { GoogleIcon } from "./social-icons";

type GoogleButtonProps = { onCredential: (credential: string) => void; text?: "signin_with" | "signup_with" };

/** Kích thước nút gốc của Google Identity Services (rộng tối đa 400px, cao 40px ở size "large"). */
const GIS_WIDTH = 400;
const GIS_HEIGHT = 40;

const LABEL = "Tiếp tục với Google";

/**
 * Nút "Tiếp tục với Google" cùng kiểu `button-social` với các nút đăng nhập khác.
 * Google chỉ cấp ID token qua nút do chính họ vẽ (iframe), nên nút thật được vẽ trong suốt, phóng to phủ kín nút hiển thị:
 * bấm vào đâu trên nút cũng mở hộp thoại Google. Chưa cấu hình NEXT_PUBLIC_GOOGLE_CLIENT_ID thì hiện nút báo "chưa cấu hình".
 */
export function GoogleButton({ onCredential, text = "signin_with" }: GoogleButtonProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [scale, setScale] = useState({ x: 1, y: 1 });

  useEffect(() => {
    if (!googleClientId || !scriptReady || !buttonRef.current || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => onCredential(credential),
    });
    buttonRef.current.replaceChildren();
    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      width: GIS_WIDTH,
      text,
    });
  }, [scriptReady, onCredential, text]);

  useEffect(() => {
    const overlay = overlayRef.current;
    if (!overlay) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) setScale({ x: width / GIS_WIDTH, y: height / GIS_HEIGHT });
    });
    observer.observe(overlay);
    return () => observer.disconnect();
  }, []);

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
          {LABEL}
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
      <div className="google-social">
        <div className="button button-secondary button-wide button-social" aria-hidden="true">
          <GoogleIcon />
          {LABEL}
        </div>
        <div ref={overlayRef} className="google-social-overlay">
          <div
            ref={buttonRef}
            style={{
              width: GIS_WIDTH,
              height: GIS_HEIGHT,
              transform: `scale(${scale.x}, ${scale.y})`,
              transformOrigin: "0 0",
            }}
          />
        </div>
      </div>
    </>
  );
}
