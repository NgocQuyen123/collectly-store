import type { ReactNode } from "react";

/** Khung trang xác thực phía khách (đăng nhập, đăng ký, quên mật khẩu, xác thực email). */
export function AuthCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="auth-page">
      <div className="auth-card">
        <h1>{title}</h1>
        {description && <p className="muted">{description}</p>}
        {children}
      </div>
    </main>
  );
}
