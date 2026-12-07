"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, getStoredUser, getToken } from "@/lib/auth-storage";

/** Chặn người chưa đăng nhập hoặc không có role admin; trả tên admin và hàm đăng xuất. */
export function useAdminGuard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [adminName, setAdminName] = useState("");

  useEffect(() => {
    let active = true;
    // Đọc localStorage sau khi mount (tránh lệch SSR) và không setState đồng bộ trong effect.
    queueMicrotask(() => {
      if (!active) return;
      const user = getStoredUser();
      if (!getToken() || user?.role !== "admin") {
        router.replace("/admin/login");
        return;
      }
      setAdminName(user.name ?? "Quản trị viên");
      setReady(true);
    });
    return () => {
      active = false;
    };
  }, [router]);

  function logout() {
    clearSession();
    router.replace("/admin/login");
  }

  return { ready, adminName, logout };
}
