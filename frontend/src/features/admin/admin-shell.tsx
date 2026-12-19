"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { AdminAlert } from "./components/admin-alert";
import { activeHref, navigationFor, permissionForPath } from "./shell/admin-navigation";
import { AdminMobileNav } from "./shell/admin-mobile-nav";
import { AdminSidebar } from "./shell/admin-sidebar";
import { AdminTopbar } from "./shell/admin-topbar";
import { useAdminGuard } from "./shell/hooks/useAdminGuard";
import { useNavBadges } from "./shell/hooks/useNavBadges";
import { useSubmenus } from "./shell/hooks/useSubmenus";

/** Khung trang quản trị: kiểm quyền rồi dựng topbar + sidebar (lọc theo quyền) + nội dung. */
export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { ready, user, can, logout } = useAdminGuard();
  const submenus = useSubmenus(pathname);
  const badges = useNavBadges(can);

  if (!ready || !user) {
    return (
      <main className="grid min-h-[70vh] place-items-center bg-[#f0f0f1] text-sm text-[#50575e]">
        Đang kiểm tra quyền truy cập…
      </main>
    );
  }

  const entries = navigationFor(can);
  const active = activeHref(entries, pathname);
  const allowed = can(permissionForPath(pathname));
  return (
    <div className="admin-root min-h-screen bg-[#f0f0f1] text-[#1d2327]">
      <AdminTopbar
        userName={user.name}
        roleLabel={user.role === "admin" ? "Quản trị viên" : "Nhân viên"}
        onLogout={logout}
      />
      <div className="flex min-h-[calc(100vh-32px)]">
        <AdminSidebar
          entries={entries}
          pathname={pathname}
          active={active}
          badges={badges}
          isOpen={submenus.isOpen}
          onToggle={submenus.toggle}
        />
        <section className="min-w-0 flex-1">
          <AdminMobileNav
            entries={entries}
            active={active}
            badges={badges}
            isOpen={submenus.isOpen}
            onToggle={submenus.toggle}
          />
          <main className="px-4 py-5 sm:px-5">
            {allowed ? children : <AdminAlert>Bạn không có quyền truy cập chức năng này.</AdminAlert>}
          </main>
        </section>
      </div>
    </div>
  );
}
