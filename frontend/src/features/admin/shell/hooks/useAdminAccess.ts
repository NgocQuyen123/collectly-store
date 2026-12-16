"use client";

import { useSession } from "@/lib/use-session";
import { canAccess, type RequiredPermission } from "../admin-permissions";

/** Kiểm quyền trong một màn admin (ẩn nút thao tác nhân viên không được phép). */
export function useAdminAccess() {
  const user = useSession();
  return {
    user,
    isAdmin: user?.role === "admin",
    can: (permission: RequiredPermission) => canAccess(user, permission),
  };
}
