"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function SiteHeader() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    const syncSession = () => setSignedIn(Boolean(localStorage.getItem("collectly-token")));
    syncSession();
    window.addEventListener("collectly-auth-change", syncSession);
    window.addEventListener("storage", syncSession);
    return () => {
      window.removeEventListener("collectly-auth-change", syncSession);
      window.removeEventListener("storage", syncSession);
    };
  }, []);
  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" href="/">collectly<span>.</span></Link>
        <nav aria-label="Điều hướng chính">
          <Link href="/products">Sản phẩm</Link>
          <Link href="/categories">Danh mục</Link>
        </nav>
        <div className="header-account">
          {signedIn ? <Link className="button button-small" href="/users">Tài khoản</Link> : <Link className="button button-small" href="/login">Đăng nhập</Link>}
        </div>
      </div>
    </header>
  );
}
