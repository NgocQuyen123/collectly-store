"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createAdminAccount } from "../api";
import { AdminAlert } from "../components/admin-alert";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../components/form-styles";
import { roleOptions, type AccountRole } from "./account-roles";

const fieldClassName = `${adminFieldClassName} mt-1.5`;
const labelClassName = "block max-w-xl text-[13px] font-medium";

/** Tạo tài khoản customer hoặc admin từ biểu mẫu quản trị. */
export function AdminAccountCreate() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const formData = new FormData(event.currentTarget);
    const identifier = String(formData.get("identifier")).trim();
    try {
      await createAdminAccount({
        name: String(formData.get("name")).trim(),
        ...(identifier.includes("@") ? { email: identifier } : { username: identifier }),
        password: String(formData.get("password")),
        role: String(formData.get("role")) as AccountRole,
      });
      router.push("/admin/accounts");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo tài khoản.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-3xl">
      <div className="mb-5 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Thêm tài khoản</h1>
        <p className="mt-1 text-[13px] text-[#50575e]">Tạo tài khoản mới cho cửa hàng.</p>
      </div>

      {error && <AdminAlert>{error}</AdminAlert>}

      <form className="space-y-4 border border-[#c3c4c7] bg-white p-5" onSubmit={handleSubmit}>
        <label className={labelClassName}>
          Tên hiển thị
          <input className={fieldClassName} name="name" minLength={2} required />
        </label>
        <label className={labelClassName}>
          Email hoặc tên đăng nhập
          <input className={fieldClassName} name="identifier" autoComplete="username" required />
        </label>
        <label className={labelClassName}>
          Mật khẩu
          <input
            className={fieldClassName}
            name="password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            required
          />
        </label>
        <label className={labelClassName}>
          Vai trò
          <select className={fieldClassName} name="role" defaultValue="customer">
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2 pt-2">
          <button className={adminPrimaryButtonClassName} disabled={busy}>
            {busy ? "Đang tạo…" : "Thêm tài khoản"}
          </button>
          <Link className={adminSecondaryButtonClassName} href="/admin/accounts">
            Hủy
          </Link>
        </div>
      </form>
    </div>
  );
}
