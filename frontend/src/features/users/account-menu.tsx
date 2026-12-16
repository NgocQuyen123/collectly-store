"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { UserIcon } from "@/components/ui/icons";
import { clearSession, isStaffUser } from "@/lib/auth-storage";
import { useSession } from "@/lib/use-session";
import { ACCOUNT_LINKS } from "./account-layout";
import { UserAvatar } from "./components/user-avatar";

/** Biểu tượng tài khoản trên thanh điều hướng, mở menu nhanh. */
export function AccountMenu() {
  const user = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open]);

  if (!user)
    return (
      <Link className="nav-icon" href="/dang-nhap" aria-label="Đăng nhập">
        <UserIcon />
      </Link>
    );

  return (
    <div className="popover-wrap" ref={wrapRef}>
      <button
        type="button"
        className="nav-icon"
        aria-label="Tài khoản"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <UserAvatar className="nav-avatar" name={user.name} src={user.avatar} fallback={<UserIcon />} />
      </button>
      {open && (
        <div className="popover" onClick={() => setOpen(false)}>
          <p className="popover-title">Xin chào, {user.name}</p>
          {isStaffUser(user) && (
            <Link className="menu-link" href="/admin">
              Trang quản trị
            </Link>
          )}
          {ACCOUNT_LINKS.slice(0, 5).map((link) => (
            <Link key={link.href} className="menu-link" href={link.href}>
              {link.label}
            </Link>
          ))}
          <button
            type="button"
            className="menu-link"
            onClick={() => {
              clearSession();
              router.push("/");
            }}
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
