"use client";

import Script from "next/script";
import { useState } from "react";
import { facebookAppId } from "../facebook-sdk";
import { FacebookIcon } from "./social-icons";

type Props = { onToken: (accessToken: string) => void; onError: (message: string) => void; busy?: boolean };

/** Nút "Tiếp tục với Facebook": nạp Facebook SDK, mở hộp thoại đăng nhập và trả access token cho server kiểm tra. */
export function FacebookButton({ onToken, onError, busy }: Props) {
  const [ready, setReady] = useState(false);
  const appId = facebookAppId;

  const click = () => {
    if (!appId) return onError("Đăng nhập Facebook chưa được cấu hình.");
    if (!ready || !window.FB) return onError("Facebook SDK đang tải, vui lòng thử lại sau giây lát.");
    window.FB.login(
      (response) => {
        if (response.authResponse?.accessToken) onToken(response.authResponse.accessToken);
        else onError("Bạn đã huỷ đăng nhập Facebook.");
      },
      { scope: "public_profile,email" },
    );
  };

  return (
    <>
      {appId && (
        <Script
          src="https://connect.facebook.net/vi_VN/sdk.js"
          strategy="afterInteractive"
          onReady={() => {
            window.FB?.init({ appId, cookie: true, xfbml: false, version: "v21.0" });
            setReady(true);
          }}
        />
      )}
      <button
        type="button"
        className="button button-secondary button-wide button-social"
        disabled={busy}
        onClick={click}
      >
        <FacebookIcon />
        Tiếp tục với Facebook
      </button>
    </>
  );
}
