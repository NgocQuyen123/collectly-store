"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { resetStaffPassword } from "../api";
import type { AdminUser, ResetPasswordResult } from "../types";

type Props = { staff: AdminUser; onClose: () => void; onDone: (message: string) => void };

/**
 * Đặt lại mật khẩu nhân viên: để hệ thống tạo mật khẩu tạm (hiện một lần để gửi cho nhân viên) hoặc tự nhập.
 * Mở luôn khoá đăng nhập sai nhiều lần.
 */
export function ResetPasswordModal({ staff, onClose, onDone }: Props) {
  const [manual, setManual] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ResetPasswordResult | null>(null);
  const [copied, setCopied] = useState(false);

  async function submit() {
    if (manual && password.length < 8) {
      setError("Mật khẩu tối thiểu 8 ký tự.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const done = await resetStaffPassword(staff._id, manual ? password : undefined);
      if (done.temporaryPassword) setResult(done);
      else onDone(`${done.message} (${staff.name})`);
    } catch (cause) {
      setError(errorText(cause, "Không đặt lại được mật khẩu."));
    } finally {
      setBusy(false);
    }
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setError("Trình duyệt không cho sao chép, hãy chọn và sao chép thủ công.");
    }
  }

  if (result?.temporaryPassword) {
    const temporary = result.temporaryPassword;
    return (
      <AdminModal
        title={`Mật khẩu tạm của ${staff.name}`}
        onClose={() => onDone(`${result.message} (${staff.name})`)}
        footer={
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            onClick={() => onDone(`${result.message} (${staff.name})`)}
          >
            Đã lưu mật khẩu
          </button>
        }
      >
        <p>Gửi mật khẩu này cho nhân viên qua kênh riêng. Mật khẩu chỉ hiện một lần.</p>
        <div className="flex items-center gap-2">
          <code className="flex-1 select-all rounded-[2px] border border-[#dcdcde] bg-[#f6f7f7] px-3 py-2 font-mono text-[15px]">
            {temporary}
          </code>
          <button type="button" className={adminSecondaryButtonClassName} onClick={() => void copy(temporary)}>
            {copied ? "Đã sao chép" : "Sao chép"}
          </button>
        </div>
        {error && <p className="text-[12px] text-[#d63638]">{error}</p>}
      </AdminModal>
    );
  }

  return (
    <AdminModal
      title={`Đặt lại mật khẩu — ${staff.name}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => void submit()}>
            {busy ? "Đang đặt lại…" : "Đặt lại mật khẩu"}
          </button>
        </>
      }
    >
      {error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{error}</p>}
      <label className="flex cursor-pointer items-center gap-2">
        <input type="radio" name="reset-mode" checked={!manual} onChange={() => setManual(false)} />
        Tạo mật khẩu tạm ngẫu nhiên
      </label>
      <label className="flex cursor-pointer items-center gap-2">
        <input type="radio" name="reset-mode" checked={manual} onChange={() => setManual(true)} />
        Tự nhập mật khẩu mới
      </label>
      {manual && (
        <AdminField label="Mật khẩu mới" hint="Tối thiểu 8 ký tự.">
          <input
            type="password"
            autoComplete="new-password"
            className={adminFieldClassName}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </AdminField>
      )}
      <p className="text-[12px] text-[#646970]">
        Mật khẩu cũ hết tác dụng ngay và khoá đăng nhập sai nhiều lần được mở. Phiên đăng nhập đang mở của nhân viên
        không bị đăng xuất; cần chặn ngay thì hãy khoá tài khoản.
      </p>
    </AdminModal>
  );
}
