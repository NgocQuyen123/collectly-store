"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "./modal";

export type ConfirmOptions = {
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  /** Nút xác nhận màu đỏ (xoá, huỷ…). */
  danger?: boolean;
};

type Pending = { options: ConfirmOptions; resolve: (ok: boolean) => void };

/** Thay `window.confirm` cho trang khách: `if (!(await confirm({...}))) return;`, rồi render `{dialog}`. */
export function useConfirm() {
  const [pending, setPending] = useState<Pending | null>(null);

  const confirm = (options: ConfirmOptions) => new Promise<boolean>((resolve) => setPending({ options, resolve }));

  function settle(ok: boolean) {
    pending?.resolve(ok);
    setPending(null);
  }

  const dialog = pending ? (
    <Modal
      title={pending.options.title}
      onClose={() => settle(false)}
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={() => settle(false)}>
            Không
          </button>
          <button
            type="button"
            autoFocus
            className={`button ${pending.options.danger ? "button-danger" : "button-primary"}`}
            onClick={() => settle(true)}
          >
            {pending.options.confirmLabel ?? "Đồng ý"}
          </button>
        </>
      }
    >
      {pending.options.message && <p>{pending.options.message}</p>}
    </Modal>
  ) : null;

  return { confirm, dialog };
}
