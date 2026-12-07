"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { clearSession, getToken } from "@/lib/auth-storage";
import { getProfile, updateProfile } from "./api";
import type { UserProfile } from "./types";

export function Profile() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    getProfile()
      .then(setProfile)
      .catch((e: Error) => setError(e.message));
  }, [router]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile) return;
    const data = new FormData(event.currentTarget);
    try {
      const updated = await updateProfile({
        name: String(data.get("name")),
        phone: String(data.get("phone")),
      });
      setProfile(updated);
      setSaved(true);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Không thể lưu hồ sơ");
    }
  }

  function logout() {
    clearSession();
    router.push("/");
  }

  if (!profile && !error) return <LoadingMessage />;
  if (error && !profile) {
    return (
      <div className="profile-gate">
        <ErrorMessage>{error}</ErrorMessage>
        <Link className="button button-primary" href="/login">
          Đăng nhập lại
        </Link>
      </div>
    );
  }
  if (!profile) return null;

  return (
    <div className="profile-layout">
      <aside className="profile-menu">
        <span className="eyebrow">TÀI KHOẢN CỦA BẠN</span>
        <h2>{profile.name}</h2>
        <p>{profile.email}</p>
        <span className="profile-role">{profile.role === "admin" ? "Quản trị viên" : "Khách hàng"}</span>
        <button className="text-button" onClick={logout}>
          Đăng xuất ↗
        </button>
      </aside>
      <form className="profile-form" onSubmit={submit}>
        <span className="eyebrow">HỒ SƠ</span>
        <h1>Thông tin cá nhân</h1>
        <p className="muted">Cập nhật thông tin liên hệ cho tài khoản của bạn.</p>
        <label>
          Họ và tên
          <input name="name" minLength={2} required defaultValue={profile.name} />
        </label>
        <label>
          Email
          <input value={profile.email} disabled />
        </label>
        <label>
          Số điện thoại
          <input name="phone" type="tel" defaultValue={profile.phone ?? ""} placeholder="09xx xxx xxx" />
        </label>
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {saved && <p className="feedback feedback-success">Thông tin đã được cập nhật.</p>}
        <button className="button button-primary">Lưu thay đổi →</button>
      </form>
    </div>
  );
}
