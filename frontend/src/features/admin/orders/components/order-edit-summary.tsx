"use client";

import { money } from "@/lib/format";
import { AdminField } from "../../components/admin-field";
import {
  adminFieldClassName,
  adminPrimaryButtonClassName,
  adminSecondaryButtonClassName,
} from "../../components/form-styles";
import { MetaBox } from "../../components/meta-box";
import type { OrderEditSummary as Summary } from "../types";
import { InfoRow } from "./info-row";

/** Cột xem trước khi sửa đơn: thay đổi gì, tổng cũ → mới, tiền hoàn, vận đơn bị huỷ; lý do + nút lưu. */
export function OrderEditSummary({
  preview,
  loading,
  error,
  invalid,
  unchanged,
  paid,
  hasInvoice,
  reason,
  onReason,
  saving,
  onSave,
  onReset,
}: {
  preview?: Summary;
  loading: boolean;
  error?: string;
  invalid?: string;
  unchanged: boolean;
  paid: boolean;
  hasInvoice: boolean;
  reason: string;
  onReason: (value: string) => void;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
}) {
  const increase = preview ? preview.total - preview.oldTotal : 0;
  return (
    <MetaBox
      title="Xem trước thay đổi"
      footer={
        <>
          <button
            type="button"
            className={adminSecondaryButtonClassName}
            disabled={saving || unchanged}
            onClick={onReset}
          >
            Hoàn tác
          </button>
          <button
            type="button"
            className={adminPrimaryButtonClassName}
            disabled={saving || unchanged || !!invalid || !!error || loading}
            onClick={onSave}
          >
            {saving ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </>
      }
    >
      <div className="space-y-3 text-[13px]" style={{ opacity: loading ? 0.6 : 1 }}>
        {unchanged && <p className="text-[#646970]">Chưa có thay đổi nào.</p>}
        {invalid && <p className="text-[#d63638]">{invalid}</p>}
        {error && <p className="text-[#d63638]">{error}</p>}
        {preview && !invalid && (
          <>
            {preview.changes.length > 0 && (
              <p>
                Sẽ cập nhật: <strong>{preview.changes.join(", ")}</strong>
              </p>
            )}
            <div>
              <InfoRow label="Tiền hàng">{money.format(preview.subtotal)}</InfoRow>
              {preview.discount > 0 && <InfoRow label="Giảm giá">−{money.format(preview.discount)}</InfoRow>}
              <InfoRow label="Phí vận chuyển">{money.format(preview.shippingFee)}</InfoRow>
              <InfoRow label="Tổng cũ">{money.format(preview.oldTotal)}</InfoRow>
              <InfoRow label="Tổng mới">
                <strong className="text-[15px]">{money.format(preview.total)}</strong>
              </InfoRow>
            </div>
            {preview.refund > 0 && (
              <p className="border-l-4 border-[#dba617] bg-[#fcf9e8] px-3 py-2">
                Khách đã thanh toán: hệ thống tạo yêu cầu hoàn <strong>{money.format(preview.refund)}</strong> (xử lý ở
                Tài chính → Hoàn tiền).
              </p>
            )}
            {paid && increase > 0 && (
              <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">
                Đơn đã thanh toán không thể tăng tổng tiền. Hãy tạo đơn mới cho phần thêm.
              </p>
            )}
            {preview.cancelWaybill && (
              <p className="border-l-4 border-[#dba617] bg-[#fcf9e8] px-3 py-2">
                Đơn đã có vận đơn ViettelPost: vận đơn sẽ bị huỷ, đơn quay về &quot;Đã xác nhận&quot; để tạo lại.
              </p>
            )}
            {hasInvoice && (preview.total !== preview.oldTotal || preview.changes.includes("sản phẩm")) && (
              <p className="border-l-4 border-[#72aee6] bg-[#f0f6fc] px-3 py-2">
                Đơn đã có hóa đơn: sau khi lưu hãy huỷ hóa đơn cũ và phát hành lại ở mục Hóa đơn.
              </p>
            )}
          </>
        )}
        <AdminField label="Lý do sửa (ghi vào lịch sử đơn)">
          <input
            className={adminFieldClassName}
            maxLength={300}
            placeholder="VD: Khách gọi đổi màu"
            value={reason}
            onChange={(event) => onReason(event.target.value)}
          />
        </AdminField>
      </div>
    </MetaBox>
  );
}
