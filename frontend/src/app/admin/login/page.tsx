import { AuthForm } from "@/features/auth/auth-form";

/** Trang đăng nhập riêng cho tài khoản có quyền quản trị. */
export default function AdminLoginPage() {
  return <AuthForm mode="login" adminLogin />;
}
