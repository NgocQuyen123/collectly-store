"use client";

import { useState } from "react";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
  adminTextareaClassName,
} from "../../components/form-styles";

type Props = {
  busy: boolean;
  onClose: () => void;
  onConfirm: (input: { restock: boolean; returnTrackingCode?: string; note?: string }) => void;
};

/** Xác nhận đã nhận hàng khách gửi trả; chọn có nhập lại kho hay không (hàng lỗi thì không). */
export function ReceiveReturnModal({ busy, onClose, onConfirm }: Props) {
  const [restock, setRestock] = useState(true);
  const [trackingCode, setTrackingCode] = useState("");
  const [note, setNote] = useState("");
  return (
    <AdminModal
      title="Xác nhận đã nhận hàng trả"
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={busy}
            onClick={() =>
              onConfirm({ restock, returnTrackingCode: trackingCode.trim() || undefined, note: note.trim() || undefined })
            }
          >
            {busy ? "Đang lưu…" : "Đã nhận hàng"}
          </button>
        </>
      }
    >
      <label className="flex items-start gap-2">
        <input type="checkbox" className="mt-0.5" checked={restock} onChange={(event) => setRestock(event.target.checked)} />
        <span>
          <strong>Nhập lại kho</strong>
          <span className="block text-[12px] text-[#646970]">Bỏ chọn nếu hàng lỗi / hư hỏng, không bán lại được.</span>
        </span>
      </label>
      <AdminField label="Mã vận đơn hàng trả">
        <input className={adminFieldClassName} value={trackingCode} maxLength={100} onChange={(event) => setTrackingCode(event.target.value)} />
      </AdminField>
      <AdminField label="Ghi chú kiểm tra hàng">
        <textarea className={adminTextareaClassName} value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} />
      </AdminField>
    </AdminModal>
  );
}
