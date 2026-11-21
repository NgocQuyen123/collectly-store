"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { ErrorMessage } from "@/components/feedback";
import { login, register } from "./api";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const session = isRegister
        ? await register(String(data.get("name")), String(data.get("email")), String(data.get("password")))
        : await login(String(data.get("email")), String(data.get("password")));
      localStorage.setItem("collectly-token", session.accessToken);
      localStorage.setItem("collectly-user", JSON.stringify(session.user));
      window.dispatchEvent(new Event("collectly-auth-change"));
      router.push("/users");
    } catch (e) { setError(e instanceof Error ? e.message : "Đã có lỗi xảy ra"); }
    finally { setBusy(false); }
  }
  return <div className="auth-layout"><div className="auth-aside"><Link className="brand" href="/">collectly<span>.</span></Link><div><span className="eyebrow">TECH, THOUGHTFULLY CHOSEN</span><h2>Món đồ tốt<br />cho ngày tốt.</h2><p>Khám phá công nghệ được tuyển chọn cho cuộc sống mỗi ngày.</p></div><span className="auth-watermark">C.</span></div><div className="auth-main"><form className="auth-form" onSubmit={submit}><span className="eyebrow">COLLECTLY STORE</span><h1>{isRegister ? "Tạo tài khoản" : "Chào mừng trở lại"}</h1><p className="muted">{isRegister ? "Bắt đầu hành trình khám phá của bạn." : "Đăng nhập để tiếp tục đến tài khoản."}</p>{isRegister && <label>Họ và tên<input name="name" autoComplete="name" minLength={2} required placeholder="Nguyễn Minh Anh" /></label>}<label>Email<input name="email" type="email" autoComplete="email" required placeholder="ban@email.com" /></label><label>Mật khẩu<input name="password" type="password" autoComplete={isRegister ? "new-password" : "current-password"} minLength={8} required placeholder="Tối thiểu 8 ký tự" /></label>{error && <ErrorMessage>{error}</ErrorMessage>}<button className="button button-primary button-wide" disabled={busy}>{busy ? "Đang xử lý…" : isRegister ? "Tạo tài khoản →" : "Đăng nhập →"}</button><p className="auth-switch">{isRegister ? "Đã có tài khoản?" : "Chưa có tài khoản?"} <Link href={isRegister ? "/login" : "/register"}>{isRegister ? "Đăng nhập" : "Đăng ký"}</Link></p></form></div></div>;
}
