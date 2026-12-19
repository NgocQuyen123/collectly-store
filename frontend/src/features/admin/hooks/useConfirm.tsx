"use client";

import { useState, type ReactNode } from "react";
import { AdminModal } from "../components/admin-modal";
import {
  adminDangerButtonClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../components/form-styles";

export type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  /** Nút xác nhận màu đỏ (xoá, huỷ…). */
  danger?: boolean;
};

type Pending = { options: ConfirmOptions; resolve: (ok: boolean) => void };

/**
 * Thay `window.confirm`: `if (!(await confirm({...}))) return;`, rồi render `{dialog}` trong component.
 * Esc / bấm nền / "Không" đều trả `false`.
 */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ options, resolve }));

  function settle(ok: boolean) {
    pending?.resolve(ok);
    setPending(null);
  }

  const dialog = pending ? (
    <AdminModal
      title={pending.options.title}
      onClose={() => settle(false)}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={() => settle(false)}>
            Không
          </button>
          <button
            type="button"
            autoFocus
            className={pending.options.danger ? adminDangerButtonClassName : adminPrimaryButtonClassName}
            onClick={() => settle(true)}
          >
            {pending.options.confirmLabel ?? "Đồng ý"}
          </button>
        </>
      }
    >
      {pending.options.message && <p className="text-[#50575e]">{pending.options.message}</p>}
    </AdminModal>
  ) : null;

  return { confirm, dialog };
}
