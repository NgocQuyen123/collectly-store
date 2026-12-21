"use client";

import { useState } from "react";
import { AdminModal } from "./admin-modal";
import { adminDangerButtonClassName, adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName, adminTextareaClassName } from "./form-styles";

type PromptModalProps = {
  title: string;
  message?: string;
  /** Lý do gợi ý; chọn "Khác" thì nhập tự do. */
  options?: string[];
  placeholder?: string;
  required?: boolean;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onClose: () => void;
  onConfirm: (text: string) => void;
};

/** Hộp thoại xác nhận kèm lý do / ghi chú (huỷ đơn, huỷ vận đơn, từ chối…). */
export function PromptModal(props: PromptModalProps) {
  const [choice, setChoice] = useState("");
  const [text, setText] = useState("");
  const value = props.options && choice !== "__other" ? choice : text.trim();
  const canConfirm = !props.required || !!value;
  return (
    <AdminModal
      title={props.title}
      onClose={props.onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={props.onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={props.danger ? adminDangerButtonClassName : adminPrimaryButtonClassName}
            disabled={!canConfirm || props.busy}
            onClick={() => props.onConfirm(value)}
          >
            {props.busy ? "Đang xử lý…" : props.confirmLabel}
          </button>
        </>
      }
    >
      {props.message && <p className="text-[#50575e]">{props.message}</p>}
      {props.options && (
        <select className={adminFieldClassName} value={choice} onChange={(event) => setChoice(event.target.value)}>
          <option value="">— Chọn lý do —</option>
          {props.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
          <option value="__other">Khác…</option>
        </select>
      )}
      {(!props.options || choice === "__other") && (
        <textarea
          className={adminTextareaClassName}
          placeholder={props.placeholder ?? "Ghi chú"}
          maxLength={300}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
      )}
    </AdminModal>
  );
}
