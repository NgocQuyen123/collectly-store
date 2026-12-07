import Link from "next/link";
import type { ReactNode } from "react";
import { authLinkClassName } from "../auth-styles";

type AuthLayoutProps = {
  mode: "login" | "register";
  adminLogin?: boolean;
  children: ReactNode;
};

const copy = {
  login: {
    title: "Tài khoản",
    description: "Quản lý tài khoản Collectly của bạn",
    switchPrompt: "Bạn chưa có tài khoản?",
    switchLabel: "Tạo tài khoản ↗",
    switchHref: "/register",
  },
  register: {
    title: "Tạo tài khoản",
    description: "Một tài khoản Collectly để lưu thông tin và tiếp tục mua sắm.",
    switchPrompt: "Đã có tài khoản Collectly?",
    switchLabel: "Đăng nhập ↗",
    switchHref: "/login",
  },
} as const;

/** Khung trang đăng nhập / đăng ký: giao diện khách hoặc giao diện admin (phong cách WordPress). */
export function AuthLayout({ mode, adminLogin = false, children }: AuthLayoutProps) {
  return adminLogin ? (
    <AdminAuthLayout>{children}</AdminAuthLayout>
  ) : (
    <CustomerAuthLayout mode={mode}>{children}</CustomerAuthLayout>
  );
}

function CustomerAuthLayout({ mode, children }: { mode: AuthLayoutProps["mode"]; children: ReactNode }) {
  const text = copy[mode];
  return (
    <main className="flex-1 bg-white px-5 pb-20 pt-12 font-[Arial,sans-serif] text-[#1d1d1f] sm:pt-14">
      <div className="mx-auto w-full max-w-[725px]">
        <section className="text-center">
          <h1 className="mt-4 text-3xl font-semibold tracking-[-1.8px] sm:text-3xl">{text.title}</h1>
          <p className="mt-5 text-base leading-relaxed text-[#424245] sm:text-lg">{text.description}</p>
          <p className="mt-2 text-sm text-[#424245]">
            {text.switchPrompt}{" "}
            <Link className={authLinkClassName} href={text.switchHref}>
              {text.switchLabel}
            </Link>
          </p>
        </section>
        {children}
      </div>
    </main>
  );
}

function AdminAuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="admin-root flex min-h-screen flex-1 items-center justify-center bg-[#f0f0f1] px-5 py-10 text-[#1d2327]">
      <div className="w-full max-w-[400px]">
        <div className="mb-5 text-center text-[28px] font-semibold tracking-tight text-[#1d2327]">
          Collectly <span className="font-normal text-[#2271b1]">Store</span>
        </div>
        <section className="border border-[#c3c4c7] bg-white px-6 py-6 shadow-[0_1px_3px_rgba(0,0,0,0.13)]">
          <div className="mb-5">
            <h1 className="text-lg font-medium">Đăng nhập quản trị</h1>
            <p className="mt-2 text-[13px] text-[#50575e]">Đăng nhập bằng tài khoản có quyền quản trị Collectly.</p>
          </div>
          <div className="-mx-6 -mb-6 border-t border-[#dcdcde] bg-[#f6f7f7] px-6 py-3 text-[13px]">
            <Link className="text-[#2271b1] hover:text-[#135e96] hover:underline" href="/">
              ← Về cửa hàng
            </Link>
          </div>
        </section>
        <div className="border-x border-b border-[#c3c4c7] bg-white px-6 pb-6">{children}</div>
      </div>
    </main>
  );
}
