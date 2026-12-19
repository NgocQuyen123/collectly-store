"use client";

import { ErrorMessage, InfoMessage } from "@/components/feedback";
import { Modal } from "@/components/ui/modal";
import { money } from "@/lib/format";
import { useEditDelivery } from "../hooks/useEditDelivery";
import type { CustomerEditSummary, CustomerOrderDetail } from "../types";

type Props = {
  order: CustomerOrderDetail;
  onClose: () => void;
  onDone: (result: CustomerEditSummary & { order: CustomerOrderDetail }) => void;
};

/** Sửa người nhận / địa chỉ / ghi chú của đơn chưa "Đang giao", có xem trước phí ship và tổng tiền mới. */
export function EditDeliveryModal({ order, onClose, onDone }: Props) {
  const form = useEditDelivery(order, onDone);
  const { draft, errors, summary } = form;
  const blocked = Boolean(form.previewError) || form.previewing;

  return (
    <Modal
      title="Sửa thông tin nhận hàng"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={onClose}>
            Đóng
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={form.saving || !form.changed || blocked}
            onClick={() => void form.submit()}
          >
            {form.saving ? "Đang lưu…" : "Lưu thay đổi"}
          </button>
        </>
      }
    >
      <div className="stack">
        {order.status === "awaiting_pickup" && order.shipment?.trackingCode && (
          <InfoMessage>
            Đơn đã có vận đơn. Đổi người nhận hoặc địa chỉ sẽ huỷ vận đơn hiện tại để cửa hàng tạo lại theo thông tin
            mới.
          </InfoMessage>
        )}
        <div className="field-grid">
          <label className="field">
            <span className="field-label">Họ tên người nhận</span>
            <input
              className={`input${errors.receiver ? " input-invalid" : ""}`}
              autoComplete="name"
              value={draft.receiver}
              maxLength={120}
              onChange={(event) => form.set({ receiver: event.target.value })}
            />
            {errors.receiver && <span className="field-error">{errors.receiver}</span>}
          </label>
          <label className="field">
            <span className="field-label">Số điện thoại</span>
            <input
              className={`input${errors.phone ? " input-invalid" : ""}`}
              inputMode="tel"
              autoComplete="tel"
              value={draft.phone}
              maxLength={13}
              onChange={(event) => form.set({ phone: event.target.value })}
            />
            {errors.phone && <span className="field-error">{errors.phone}</span>}
          </label>
        </div>

        {form.pickup ? (
          <p className="small muted">Đơn nhận tại cửa hàng: chỉ cần đổi người nhận và số điện thoại.</p>
        ) : (
          <>
            <div className="field-grid">
              <label className="field">
                <span className="field-label">Tỉnh / Thành phố</span>
                <select
                  className={`select${errors.provinceId ? " input-invalid" : ""}`}
                  value={draft.provinceId || ""}
                  onChange={(event) => form.selectProvince(Number(event.target.value))}
                >
                  <option value="">Chọn Tỉnh/Thành phố</option>
                  {form.provinces.map((province) => (
                    <option key={province.provinceId} value={province.provinceId}>
                      {province.provinceName}
                    </option>
                  ))}
                </select>
                {errors.provinceId && <span className="field-error">{errors.provinceId}</span>}
              </label>
              <label className="field">
                <span className="field-label">Phường / Xã</span>
                <select
                  className={`select${errors.wardId ? " input-invalid" : ""}`}
                  value={draft.wardId || ""}
                  disabled={!draft.provinceId || form.loadingWards}
                  onChange={(event) => form.selectWard(Number(event.target.value))}
                >
                  <option value="">{form.loadingWards ? "Đang tải…" : "Chọn Phường/Xã"}</option>
                  {form.wards.map((ward) => (
                    <option key={ward.wardId} value={ward.wardId}>
                      {ward.wardName}
                    </option>
                  ))}
                </select>
                {errors.wardId && <span className="field-error">{errors.wardId}</span>}
              </label>
            </div>
            <label className="field">
              <span className="field-label">Địa chỉ chi tiết</span>
              <input
                className={`input${errors.detail ? " input-invalid" : ""}`}
                placeholder="Số nhà, tên đường, toà nhà…"
                autoComplete="street-address"
                value={draft.detail}
                maxLength={300}
                onChange={(event) => form.set({ detail: event.target.value })}
              />
              {errors.detail && <span className="field-error">{errors.detail}</span>}
            </label>
          </>
        )}

        <label className="field">
          <span className="field-label">Ghi chú cho cửa hàng</span>
          <textarea
            className="textarea"
            rows={2}
            maxLength={500}
            placeholder="Ví dụ: giao giờ hành chính"
            value={draft.note}
            onChange={(event) => form.set({ note: event.target.value })}
          />
        </label>

        {form.previewing && <p className="small muted">Đang tính lại phí vận chuyển…</p>}
        {form.previewError && <ErrorMessage>{form.previewError}</ErrorMessage>}
        {summary && (
          <dl className="info-list">
            <div>
              <dt>Thay đổi</dt>
              <dd>{summary.changes.join(", ") || "Không có"}</dd>
            </div>
            <div>
              <dt>Phí vận chuyển</dt>
              <dd>{summary.shippingFee ? money.format(summary.shippingFee) : "Miễn phí"}</dd>
            </div>
            <div>
              <dt>Tổng cộng</dt>
              <dd>
                {summary.total !== summary.oldTotal && (
                  <>
                    <del className="muted">{money.format(summary.oldTotal)}</del>{" "}
                  </>
                )}
                <strong>{money.format(summary.total)}</strong>
              </dd>
            </div>
            {summary.refund > 0 && (
              <div>
                <dt>Hoàn lại</dt>
                <dd className="text-success">{money.format(summary.refund)}</dd>
              </div>
            )}
          </dl>
        )}
        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
      </div>
    </Modal>
  );
}
