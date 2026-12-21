"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import type { StaffPermission } from "../../shell/admin-permissions";
import { createStaff, updatePermissions, updateStaff } from "../api";
import type { AdminUser, StaffProfileInput } from "../types";

const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

const samePermissions = (a: StaffPermission[], b: StaffPermission[]) =>
  a.length === b.length && a.every((permission) => b.includes(permission));

/** Thêm nhân viên hoặc sửa tên / email / SĐT / quyền của nhân viên có sẵn (chỉ gửi phần đã đổi). */
export function useStaffForm(staff: AdminUser | null, onSaved: (message: string) => void) {
  const [name, setName] = useState(staff?.name ?? "");
  const [email, setEmail] = useState(staff?.email ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [password, setPassword] = useState("");
  const [permissions, setPermissions] = useState<StaffPermission[]>(staff?.permissions ?? ["orders"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function validate() {
    if (name.trim().length < 2) return "Vui lòng nhập họ tên.";
    if (!EMAIL_PATTERN.test(email.trim())) return "Email không hợp lệ.";
    if (phone.trim() && !/^[0-9+\s.-]{8,20}$/.test(phone.trim())) return "Số điện thoại không hợp lệ.";
    if (!staff && password.length < 8) return "Mật khẩu tối thiểu 8 ký tự.";
    if (permissions.length === 0) return "Chọn ít nhất một quyền.";
    return "";
  }

  function profileChanges(current: AdminUser): StaffProfileInput {
    const changes: StaffProfileInput = {};
    if (name.trim() !== current.name) changes.name = name.trim();
    if (email.trim().toLowerCase() !== (current.email ?? "").toLowerCase()) changes.email = email.trim();
    if (phone.trim() !== (current.phone ?? "")) changes.phone = phone.trim();
    return changes;
  }

  async function submit() {
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      if (!staff) {
        await createStaff({ name: name.trim(), email: email.trim(), password, permissions });
        onSaved("Đã tạo tài khoản nhân viên.");
        return;
      }
      const changes = profileChanges(staff);
      const permissionsChanged = !samePermissions(permissions, staff.permissions);
      if (!Object.keys(changes).length && !permissionsChanged) {
        setError("Không có thay đổi nào.");
        return;
      }
      if (Object.keys(changes).length) await updateStaff(staff._id, changes);
      if (permissionsChanged) await updatePermissions(staff._id, permissions);
      onSaved(`Đã cập nhật tài khoản ${name.trim()}.`);
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu."));
    } finally {
      setBusy(false);
    }
  }

  return {
    fields: { name, email, phone, password },
    setName,
    setEmail,
    setPhone,
    setPassword,
    permissions,
    setPermissions,
    busy,
    error,
    submit,
  };
}
