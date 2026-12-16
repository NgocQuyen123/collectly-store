"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import type { StaffPermission } from "../../shell/admin-permissions";
import { createStaff, updatePermissions } from "../api";
import type { AdminUser } from "../types";
import { PermissionChecklist } from "./permission-checklist";

type Props = { staff: AdminUser | null; onClose: () => void; onSaved: (message: string) => void };

/** Thêm nhân viên mới hoặc sửa quyền của nhân viên có sẵn. */
export function StaffFormModal({ staff, onClose, onSaved }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState<StaffPermission[]>(staff?.permissions ?? ["orders"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    if (permissions.length === 0) return setError("Chọn ít nhất một quyền.");
    if (!staff) {
      if (name.trim().length < 2) return setError("Vui lòng nhập họ tên.");
      if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError("Email không hợp lệ.");
      if (password.length < 8) return setError("Mật khẩu tối thiểu 8 ký tự.");
    }
    setBusy(true);
    setError("");
    try {
      if (staff) await updatePermissions(staff._id, permissions);
      else await createStaff({ name: name.trim(), email: email.trim(), password, permissions });
      onSaved(staff ? `Đã cập nhật quyền của ${staff.name}.` : "Đã tạo tài khoản nhân viên.");
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal
      title={staff ? `Phân quyền — ${staff.name}` : "Thêm nhân viên"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => void submit()}>
            {busy ? "Đang lưu…" : staff ? "Lưu quyền" : "Tạo tài khoản"}
          </button>
        </>
      }
    >
      {error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{error}</p>}
      {!staff && (
        <>
          <AdminField label="Họ tên *">
            <input className={adminFieldClassName} value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
          </AdminField>
          <AdminField label="Email đăng nhập *">
            <input type="email" className={adminFieldClassName} value={email} onChange={(event) => setEmail(event.target.value)} />
          </AdminField>
          <AdminField label="Mật khẩu tạm *" hint="Tối thiểu 8 ký tự. Nhân viên nên đổi mật khẩu sau lần đăng nhập đầu.">
            <input
              type="password"
              autoComplete="new-password"
              className={adminFieldClassName}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </AdminField>
        </>
      )}
      <PermissionChecklist value={permissions} onChange={setPermissions} />
    </AdminModal>
  );
}
