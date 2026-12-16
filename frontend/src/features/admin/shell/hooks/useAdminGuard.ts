"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { clearSession, getStoredUser, getToken, isStaffUser, isTokenExpired } from "@/lib/auth-storage";
import { useSession } from "@/lib/use-session";
import { canAccess, type RequiredPermission } from "../admin-permissions";

/** Chặn người chưa đăng nhập hoặc không phải admin/nhân viên; trả người dùng, hàm kiểm quyền và đăng xuất. */
export function useAdminGuard() {
  const router = useRouter();
  const user = useSession();

  useEffect(() => {
    const token = getToken();
    // Phiên hết hạn (token sống 24 giờ) thì xoá luôn thông tin người dùng còn lưu, tránh hiện "Xin chào" mà gọi API bị 401.
    if (token && isTokenExpired(token)) {
      clearSession();
      return;
    }
    if (!token || !isStaffUser(getStoredUser())) router.replace("/admin/login");
  }, [router, user]);

  return {
    ready: isStaffUser(user),
    user,
    can: (permission: RequiredPermission) => canAccess(user, permission),
    logout() {
      clearSession();
      router.replace("/admin/login");
    },
  };
}
