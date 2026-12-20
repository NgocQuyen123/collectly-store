import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminLoginPage } from "@/features/auth/admin-login-page";

/** Trang đăng nhập riêng cho admin / nhân viên. */
export default function Page() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminLoginPage />
    </Suspense>
  );
}
