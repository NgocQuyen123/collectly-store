"use client";

import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { useStaffForm } from "../hooks/useStaffForm";
import type { AdminUser } from "../types";
import { PermissionChecklist } from "./permission-checklist";

type Props = { staff: AdminUser | null; onClose: () => void; onSaved: (message: string) => void };

/** Thêm nhân viên mới hoặc sửa thông tin + quyền của nhân viên có sẵn. */
export function StaffFormModal({ staff, onClose, onSaved }: Props) {
  const form = useStaffForm(staff, onSaved);
  const { fields } = form;

  return (
    <AdminModal
      title={staff ? `Sửa nhân viên — ${staff.name}` : "Thêm nhân viên"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={form.busy}
            onClick={() => void form.submit()}
          >
            {form.busy ? "Đang lưu…" : staff ? "Lưu thay đổi" : "Tạo tài khoản"}
          </button>
        </>
      }
    >
      {form.error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{form.error}</p>}
      <AdminField label="Họ tên *">
        <input
          className={adminFieldClassName}
          value={fields.name}
          maxLength={120}
          onChange={(event) => form.setName(event.target.value)}
        />
      </AdminField>
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Email đăng nhập *" hint={staff ? "Đổi email = đổi tên đăng nhập của nhân viên." : undefined}>
          <input
            type="email"
            className={adminFieldClassName}
            value={fields.email}
            onChange={(event) => form.setEmail(event.target.value)}
          />
        </AdminField>
        <AdminField label="Số điện thoại">
          <input
            inputMode="tel"
            className={adminFieldClassName}
            value={fields.phone}
            maxLength={20}
            onChange={(event) => form.setPhone(event.target.value)}
          />
        </AdminField>
      </div>
      {!staff && (
        <AdminField label="Mật khẩu tạm *" hint="Tối thiểu 8 ký tự. Nhân viên nên đổi mật khẩu sau lần đăng nhập đầu.">
          <input
            type="password"
            autoComplete="new-password"
            className={adminFieldClassName}
            value={fields.password}
            onChange={(event) => form.setPassword(event.target.value)}
          />
        </AdminField>
      )}
      <PermissionChecklist value={form.permissions} onChange={form.setPermissions} />
    </AdminModal>
  );
}
