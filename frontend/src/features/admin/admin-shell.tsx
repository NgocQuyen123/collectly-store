"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const adminNavigation = [
  { label: "Tổng quan", href: "/admin/dashboard", icon: "dashboard" },
  { label: "Sản phẩm", href: "/admin/products", icon: "products" },
  { label: "Danh mục", href: "/admin/categories", icon: "categories" },
] as const;
const accountNavigation = [
  { label: "Tất cả tài khoản", href: "/admin/accounts" },
  { label: "Thêm tài khoản", href: "/admin/accounts/new" },
] as const;

/** Vẽ biểu tượng gọn, tương ứng với chức năng của từng mục menu admin. */
function AdminMenuIcon({ name }: { name: "dashboard" | "products" | "categories" | "accounts" }) {
  if (name === "dashboard") {
    return <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 13a9 9 0 1 1 18 0"/><path d="M12 13 17 8"/><path d="M5 18h14"/><circle cx="12" cy="13" r="1" fill="currentColor"/></svg>;
  }

  if (name === "products") {
    return <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8"/><path d="M12 13v9"/><path d="m7.5 5.5 9 5"/></svg>;
  }

  if (name === "accounts") {
    return <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20v-1a6.5 6.5 0 0 1 13 0v1"/><path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14a5.5 5.5 0 0 1 3.5 5.1v.9"/></svg>;
  }

  return <svg aria-hidden="true" className="size-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5v-11Z"/><path d="M3 9h18"/></svg>;
}

/** Xác thực phiên admin ở trình duyệt và dựng khung điều hướng trang quản trị. */
export function AdminShell({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [adminName, setAdminName] = useState("");
  const [accountsOpen, setAccountsOpen] = useState(() => pathname.startsWith("/admin/accounts"));

  /** Chặn người chưa đăng nhập hoặc không có role admin khỏi các trang quản trị. */
  useEffect(() => {
    const token = localStorage.getItem("collectly-token");
    const rawUser = localStorage.getItem("collectly-user");
    try {
      const user = rawUser ? JSON.parse(rawUser) as { name?: string; role?: string } : null;
      if (!token || user?.role !== "admin") {
        router.replace("/admin/login");
        return;
      }
      setAdminName(user.name ?? "Quản trị viên");
      setReady(true);
    } catch {
      router.replace("/admin/login");
    }
  }, [router]);

  /** Xóa phiên hiện tại và đưa quản trị viên về màn hình đăng nhập admin. */
  function handleLogout() {
    localStorage.removeItem("collectly-token");
    localStorage.removeItem("collectly-user");
    window.dispatchEvent(new Event("collectly-auth-change"));
    router.replace("/admin/login");
  }

  if (!ready) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#f0f0f1] text-sm text-[#50575e]">
        Đang kiểm tra quyền truy cập…
      </main>
    );
  }

  return (
    <div className="admin-root min-h-screen bg-[#f0f0f1] text-[#1d2327]">
      <header className="flex h-8 items-center justify-between bg-[#1d1d1d] px-4 text-[13px] text-white">
        <Link className="font-semibold text-white hover:text-[#72aee6]" href="/admin/dashboard">
          Collectly Store <span className="font-normal text-[#a7aaad]">— Quản trị</span>
        </Link>
        <div className="flex items-center gap-4">
          <span className="hidden text-[#c3c4c7] sm:inline">Xin chào, {adminName}</span>
          <button className="text-[#f0f0f1] hover:text-[#72aee6]" onClick={handleLogout} type="button">
            Đăng xuất
          </button>
        </div>
      </header>

      <div className="flex min-h-[calc(100vh-32px)]">
        <aside className="hidden w-40 shrink-0 bg-[#1d1d1d] pt-3 text-[13px] text-white md:block">
          <nav aria-label="Điều hướng quản trị" className="space-y-0.5">
            {adminNavigation.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  className={`relative flex items-center gap-3 px-4 py-2.5 text-white transition-colors ${
                    active ? "bg-[#3858e9] font-medium" : "hover:bg-[#2c2c2c]"
                  }`}
                  href={item.href}
                >
                  <AdminMenuIcon name={item.icon} />
                  {item.label}
                </Link>
              );
            })}
            <div>
              <button
                aria-expanded={accountsOpen}
                className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-white transition-colors ${
                  pathname.startsWith("/admin/accounts") ? "bg-[#2c2c2c]" : "hover:bg-[#2c2c2c]"
                }`}
                onClick={() => setAccountsOpen((open) => !open)}
                type="button"
              >
                <AdminMenuIcon name="accounts" />
                <span className="flex-1">Tài khoản</span>
                <svg aria-hidden="true" className={`size-3 transition-transform ${accountsOpen ? "rotate-180" : ""}`} viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="m2 4 4 4 4-4" /></svg>
              </button>
              {accountsOpen && (
                <ul className="bg-[#2c2c2c] py-1">
                  {accountNavigation.map((item) => (
                    <li key={item.href}>
                      <Link
                        aria-current={pathname === item.href ? "page" : undefined}
                        className={`block py-2 pl-12 pr-3 text-[12px] text-white hover:bg-[#383838] ${
                          pathname === item.href ? "font-semibold" : ""
                        }`}
                        href={item.href}
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </nav>
        </aside>

        <section className="min-w-0 flex-1">
          <nav aria-label="Điều hướng quản trị" className="flex gap-1 overflow-x-auto border-b border-[#c3c4c7] bg-white px-4 py-2 text-[13px] md:hidden">
            {adminNavigation.map((item) => (
              <Link className={`whitespace-nowrap px-3 py-2 ${pathname === item.href ? "border-b-2 border-[#2271b1] font-semibold text-[#1d2327]" : "text-[#50575e]"}`} href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
            <button className="whitespace-nowrap px-3 py-2 text-[#50575e]" onClick={() => setAccountsOpen((open) => !open)} type="button">
              Tài khoản {accountsOpen ? "▴" : "▾"}
            </button>
            {accountsOpen && accountNavigation.map((item) => (
              <Link className={`whitespace-nowrap px-3 py-2 ${pathname === item.href ? "font-semibold text-[#3858e9]" : "text-[#50575e]"}`} href={item.href} key={item.href}>
                {item.label}
              </Link>
            ))}
          </nav>
          <main className="px-4 py-5 sm:px-5">{children}</main>
        </section>
      </div>
    </div>
  );
}
