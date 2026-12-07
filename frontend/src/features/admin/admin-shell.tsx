"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AdminMobileNav } from "./shell/admin-mobile-nav";
import { AdminSidebar } from "./shell/admin-sidebar";
import { AdminTopbar } from "./shell/admin-topbar";
import { useAdminGuard } from "./shell/hooks/useAdminGuard";
import { useSubmenus } from "./shell/hooks/useSubmenus";

/** Khung trang quản trị: kiểm quyền admin rồi dựng topbar + sidebar + nội dung. */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, adminName, logout } = useAdminGuard();
  const submenus = useSubmenus(pathname);

  if (!ready) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#f0f0f1] text-sm text-[#50575e]">
        Đang kiểm tra quyền truy cập…
      </main>
    );
  }

  return (
    <div className="admin-root min-h-screen bg-[#f0f0f1] text-[#1d2327]">
      <AdminTopbar adminName={adminName} onLogout={logout} />
      <div className="flex min-h-[calc(100vh-32px)]">
        <AdminSidebar pathname={pathname} isOpen={submenus.isOpen} onToggle={submenus.toggle} />
        <section className="min-w-0 flex-1">
          <AdminMobileNav pathname={pathname} isOpen={submenus.isOpen} onToggle={submenus.toggle} />
          <main className="px-4 py-5 sm:px-5">{children}</main>
        </section>
      </div>
    </div>
  );
}
