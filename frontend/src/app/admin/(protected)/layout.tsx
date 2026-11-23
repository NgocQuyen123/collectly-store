import type { ReactNode } from "react";
import { AdminShell } from "@/features/admin/admin-shell";

/** Bọc các trang admin cần đăng nhập trong thanh điều hướng quản trị. */
export default function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  return <AdminShell>{children}</AdminShell>;
}
