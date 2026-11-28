"use client";

import Link from "next/link";
import Script from "next/script";
import { useRouter } from "next/navigation";
import type { FormEvent, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { ErrorMessage } from "@/components/feedback";
import { login, register, registerWithGoogle } from "./api";
import type { Session } from "./types";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential: string }) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: { theme: string; size: string; width: number; text: string },
          ) => void;
        };
      };
    };
  }
}

const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

const inputClassName =
  "h-[62px] w-full rounded-[14px] border border-[#a1a1a6] px-5 text-base outline-none placeholder:text-[#737378] focus:border-[#0071e3] focus:ring-2 focus:ring-[#0071e3]/20";

/** Chọn biểu mẫu đăng nhập hoặc đăng ký dựa trên chế độ của trang hiện tại. */
export function AuthForm({
  mode,
  adminLogin = false,
}: {
  mode: "login" | "register";
  adminLogin?: boolean;
}) {
  return mode === "register" ? <RegisterForm /> : <LoginForm adminLogin={adminLogin} />;
}

/** Lưu phiên đăng nhập vào trình duyệt và chuyển người dùng đến trang hồ sơ. */
function useSaveSession(destination = "/users") {
  const router = useRouter();

  return useCallback(
    (session: Session) => {
      localStorage.setItem("collectly-token", session.accessToken);
      localStorage.setItem("collectly-user", JSON.stringify(session.user));
      window.dispatchEvent(new Event("collectly-auth-change"));
      router.push(destination);
    },
    [destination, router],
  );
}

/** Hiển thị tiêu đề, mô tả và liên kết chuyển giữa đăng nhập và đăng ký. */
function AuthLayout({
  mode,
  adminLogin = false,
  children,
}: {
  mode: "login" | "register";
  adminLogin?: boolean;
  children: ReactNode;
}) {
  const isRegister = mode === "register";

  return (
    <main className={adminLogin
      ? "admin-root flex min-h-screen flex-1 items-center justify-center bg-[#f0f0f1] px-5 py-10 text-[#1d2327]"
      : "flex-1 bg-white px-5 pb-20 pt-12 font-[Arial,sans-serif] text-[#1d1d1f] sm:pt-14"}>
      <div className={adminLogin ? "w-full max-w-[400px]" : "mx-auto w-full max-w-[725px]"}>
        {adminLogin && (
          <div className="mb-5 text-center text-[28px] font-semibold tracking-tight text-[#1d2327]">
            Collectly <span className="font-normal text-[#2271b1]">Store</span>
          </div>
        )}
        <section className={adminLogin ? "border border-[#c3c4c7] bg-white px-6 py-6 shadow-[0_1px_3px_rgba(0,0,0,0.13)]" : "text-center"}>
          <div className={adminLogin ? "mb-5" : "text-center"}>
            <h1 className={adminLogin ? "text-lg font-medium" : "mt-4 text-3xl font-semibold tracking-[-1.8px] sm:text-3xl"}>
              {adminLogin ? "Đăng nhập quản trị" : isRegister ? "Tạo tài khoản" : "Tài khoản"}
            </h1>
            <p className={adminLogin ? "mt-2 text-[13px] text-[#50575e]" : "mt-5 text-base leading-relaxed text-[#424245] sm:text-lg"}>
            {adminLogin
              ? "Đăng nhập bằng tài khoản có quyền quản trị Collectly."
              : isRegister
              ? "Một tài khoản Collectly để lưu thông tin và tiếp tục mua sắm."
              : "Quản lý tài khoản Collectly của bạn"}
            </p>
            {!adminLogin && (
              <p className="mt-2 text-sm text-[#424245]">
                {isRegister ? "Đã có tài khoản Collectly?" : "Bạn chưa có tài khoản?"}{" "}
                <Link
                  className="font-medium text-blue-600 hover:underline"
                  href={isRegister ? "/login" : "/register"}
                >
                  {isRegister ? "Đăng nhập ↗" : "Tạo tài khoản ↗"}
                </Link>
              </p>
            )}
          </div>
          {adminLogin ? <div className="-mx-6 -mb-6 border-t border-[#dcdcde] bg-[#f6f7f7] px-6 py-3 text-[13px]">
            <Link className="text-[#2271b1] hover:text-[#135e96] hover:underline" href="/">← Về cửa hàng</Link>
          </div> : null}
        </section>

        {adminLogin ? <div className="border-x border-b border-[#c3c4c7] bg-white px-6 pb-6">{children}</div> : children}
      </div>
    </main>
  );
}

/** Xử lý đăng nhập hai bước: nhập định danh trước, sau đó nhập mật khẩu. */
function LoginForm({ adminLogin = false }: { adminLogin?: boolean }) {
  const saveSession = useSaveSession(adminLogin ? "/admin/dashboard" : "/users");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState<"identifier" | "password">(adminLogin ? "password" : "identifier");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  /** Cập nhật định danh; nếu bị xóa thì quay lại bước nhập email/tên đăng nhập. */
  function handleIdentifierChange(value: string) {
    setIdentifier(value);
    if (!value.trim()) {
      setStep(adminLogin ? "password" : "identifier");
      setPassword("");
    }
  }

  /** Chuyển sang bước mật khẩu hoặc gửi thông tin đăng nhập đến backend. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (step === "identifier") {
      if (identifier.trim()) setStep("password");
      return;
    }

    setBusy(true);
    const formData = new FormData(event.currentTarget);

    try {
      const session = await login(
        String(formData.get("identifier")),
        String(formData.get("password")),
      );
      if (adminLogin && session.user.role !== "admin") {
        setError("Tài khoản này không có quyền quản trị.");
        return;
      }
      saveSession(session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đã có lỗi xảy ra");
    } finally {
      setBusy(false);
    }
  }

  const canContinue = Boolean(identifier.trim());
  const canSignIn = Boolean(password.trim());

  return (
    <AuthLayout mode="login" adminLogin={adminLogin}>
      <form className={adminLogin ? "space-y-4 pt-5" : "mx-auto mt-9 max-w-[725px] space-y-4"} onSubmit={handleSubmit}>
        <input
          className={adminLogin
            ? "h-9 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[14px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]"
            : inputClassName}
          name="identifier"
          type="text"
          autoFocus={!adminLogin && step === "identifier"}
          autoComplete="username"
          required
          placeholder={adminLogin ? "Tên người dùng hoặc email" : "Email hoặc tên đăng nhập"}
          value={identifier}
          onChange={(event) => handleIdentifierChange(event.target.value)}
        />

        {step === "password" && (
          <input
            className={adminLogin
              ? "h-9 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[14px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]"
              : inputClassName}
            name="password"
            type="password"
            autoFocus={!adminLogin}
            autoComplete="current-password"
            minLength={8}
            required
            placeholder="Mật khẩu"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}

        <div className={adminLogin ? "flex items-center justify-between text-[13px]" : "text-sm leading-relaxed text-[#424245]"}>
          {!adminLogin && <p>Thông tin tài khoản Collectly giúp bạn đăng nhập an toàn và truy cập hồ sơ mua sắm của mình.</p>}
          <Link className={adminLogin ? "text-[#2271b1] hover:underline" : "mt-5 inline-block font-medium text-blue-600 hover:underline"} href="/forgot-password">
            {adminLogin ? "Quên mật khẩu?" : "Bạn đã quên mật khẩu? ↗"}
          </Link>
        </div>

        {error && <ErrorMessage>{error}</ErrorMessage>}

        {canContinue && (
          <button
            className={`${adminLogin ? "flex h-9 w-full items-center justify-center rounded-[3px] border border-[#2271b1] px-3 text-[13px] font-medium text-white" : "flex h-[54px] w-full items-center justify-center rounded-[14px] px-5 text-base font-semibold text-white"} transition-colors disabled:cursor-not-allowed ${
              step === "password" && !canSignIn
                ? adminLogin ? "bg-[#8c8f94]" : "bg-[#9bc9f5]"
                : adminLogin ? "bg-[#2271b1] hover:bg-[#135e96]" : "bg-[#0071e3] hover:bg-[#005bb5]"
            }`}
            disabled={busy || (step === "password" && !canSignIn)}
          >
            {busy ? "Đang xử lý…" : adminLogin ? "Đăng nhập" : step === "identifier" ? "Tiếp tục" : "Đăng nhập"}
          </button>
        )}
      </form>
    </AuthLayout>
  );
}

/** Xác thực các trường đăng ký, tạo tài khoản rồi lưu phiên trả về. */
function RegisterForm() {
  const saveSession = useSaveSession();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  /** Gửi dữ liệu đăng ký và hiển thị lỗi nếu backend từ chối yêu cầu. */
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const formData = new FormData(event.currentTarget);
    const password = String(formData.get("password"));
    const confirmPassword = String(formData.get("confirmPassword"));

    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận chưa khớp.");
      setBusy(false);
      return;
    }

    const name = `${String(formData.get("firstName") ?? "").trim()} ${String(
      formData.get("lastName") ?? "",
    ).trim()}`.trim();

    try {
      const session = await register(name, String(formData.get("identifier")), password);
      saveSession(session);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Đã có lỗi xảy ra");
    } finally {
      setBusy(false);
    }
  }

  /** Đăng ký bằng thông tin xác thực Google rồi lưu phiên đăng nhập. */
  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setError("");
      setBusy(true);
      try {
        saveSession(await registerWithGoogle(credential));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Đã có lỗi xảy ra");
      } finally {
        setBusy(false);
      }
    },
    [saveSession],
  );

  return (
    <AuthLayout mode="register">
      <form className="mx-auto mt-9 max-w-[725px] space-y-4" onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <input
            className={`${inputClassName} focus:border-[#526e98] focus:ring-[#526e98]/20`}
            name="firstName"
            autoComplete="given-name"
            required
            placeholder="Tên"
          />
          <input
            className={`${inputClassName} focus:border-[#526e98] focus:ring-[#526e98]/20`}
            name="lastName"
            autoComplete="family-name"
            required
            placeholder="Họ"
          />
        </div>

        <input
          className={inputClassName}
          name="identifier"
          type="text"
          autoComplete="username"
          required
          placeholder="Email hoặc tên đăng nhập"
        />
        <input
          className={inputClassName}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          placeholder="Mật khẩu"
        />
        <input
          className={inputClassName}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          placeholder="Xác nhận mật khẩu"
        />

        {error && <ErrorMessage>{error}</ErrorMessage>}

        <button
          className="flex h-[54px] w-full items-center justify-center rounded-[14px] bg-[#0071e3] px-5 text-base font-semibold text-white transition-colors hover:bg-[#005bb5] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={busy}
        >
          {busy ? "Đang xử lý…" : "Tạo tài khoản"}
        </button>

        {googleClientId && (
          <>
            <div className="flex items-center gap-4 py-2 text-sm text-[#6e6e73]">
              <span className="h-px flex-1 bg-[#d2d2d7]" />
              hoặc đăng ký với
              <span className="h-px flex-1 bg-[#d2d2d7]" />
            </div>
            <GoogleSignup onCredential={handleGoogleCredential} />
          </>
        )}
      </form>
    </AuthLayout>
  );
}

/** Tải Google Identity Services và gắn nút đăng ký vào phần tử tham chiếu. */
function GoogleSignup({ onCredential }: { onCredential: (credential: string) => void }) {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);

  /** Khởi tạo SDK và vẽ nút Google sau khi script cùng phần tử đã sẵn sàng. */
  useEffect(() => {
    if (!scriptReady || !buttonRef.current || !googleClientId || !window.google) return;

    window.google.accounts.id.initialize({
      client_id: googleClientId,
      callback: ({ credential }) => onCredential(credential),
    });
    buttonRef.current.replaceChildren();
    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      width: 350,
      text: "signup_with",
    });
  }, [scriptReady, onCredential]);

  /** Báo cho component biết SDK đã tải xong và cung cấp vùng chứa nút. */
  return (
    <>
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
      <div className="flex min-h-10 justify-center" ref={buttonRef} />
    </>
  );
}
