"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { clearSession, getToken } from "@/lib/auth-storage";
import { useSession } from "@/lib/use-session";
import { UserAvatar } from "./components/user-avatar";

export const ACCOUNT_LINKS = [
  { href: "/tai-khoan", label: "Thông tin cá nhân" },
  { href: "/tai-khoan/don-hang", label: "Đơn hàng của tôi" },
  { href: "/tai-khoan/doi-tra", label: "Đổi / trả hàng" },
  { href: "/tai-khoan/hoan-tien", label: "Hoàn tiền" },
  { href: "/tai-khoan/yeu-thich", label: "Yêu thích" },
  { href: "/tai-khoan/da-xem", label: "Đã xem gần đây" },
  { href: "/tai-khoan/dia-chi", label: "Sổ địa chỉ" },
  { href: "/tai-khoan/thong-bao", label: "Thông báo" },
  { href: "/tai-khoan/doi-mat-khau", label: "Đổi mật khẩu" },
] as const;

/** Khung trang tài khoản: menu trái + nội dung; chưa đăng nhập thì chuyển tới trang đăng nhập. */
export function AccountLayout({ children }: { children: ReactNode }) {
  const user = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!getToken()) router.replace(`/dang-nhap?next=${encodeURIComponent(pathname)}`);
  }, [pathname, router]);

  if (!user) return null;
  const isActive = (href: string) => (href === "/tai-khoan" ? pathname === href : pathname.startsWith(href));

  return (
    <main className="page-shell section account-layout">
      <nav className="account-nav" aria-label="Tài khoản">
        <div className="account-user">
          <UserAvatar className="account-avatar" name={user.name} src={user.avatar} />
          <div className="account-user-text">
            <strong title={user.name}>{user.name}</strong>
            <span className="small muted" title={user.email}>
              {user.email}
            </span>
          </div>
        </div>
        {ACCOUNT_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className={isActive(link.href) ? "active" : ""}>
            {link.label}
          </Link>
        ))}
        <button
          type="button"
          onClick={() => {
            clearSession();
            router.push("/");
          }}
        >
          Đăng xuất
        </button>
      </nav>
      <section className="account-content">{children}</section>
    </main>
  );
}
