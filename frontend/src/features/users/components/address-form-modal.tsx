"use client";

import { ErrorMessage } from "@/components/feedback";
import { Modal } from "@/components/ui/modal";
import { useAddressForm } from "../hooks/useAddressForm";
import type { AddressInput, UserAddress } from "../types";

type Props = { initial: UserAddress | null; onClose: () => void; onSubmit: (input: AddressInput) => Promise<void> };

/** Form địa chỉ trong hộp thoại: người nhận, SĐT, Tỉnh/TP → Phường/Xã, địa chỉ chi tiết. */
export function AddressFormModal({ initial, onClose, onSubmit }: Props) {
  const form = useAddressForm(initial, onSubmit);
  const { draft, errors } = form;
  return (
    <Modal
      title={initial ? "Sửa địa chỉ" : "Thêm địa chỉ mới"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="button button-secondary" onClick={onClose}>
            Huỷ
          </button>
          <button
            type="button"
            className="button button-primary"
            disabled={form.saving}
            onClick={() => void form.submit()}
          >
            {form.saving ? "Đang lưu…" : "Lưu địa chỉ"}
          </button>
        </>
      }
    >
      <div
        className="stack"
        onKeyDown={(event) => {
          // Enter trong ô nhập = Lưu (footer nằm ngoài vùng form nên không tự submit).
          if (
            event.key === "Enter" &&
            event.target instanceof HTMLInputElement &&
            event.target.type !== "checkbox" &&
            !form.saving
          ) {
            event.preventDefault();
            void form.submit();
          }
        }}
      >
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
        <label className="check">
          <input
            type="checkbox"
            checked={!!draft.isDefault}
            onChange={(event) => form.set({ isDefault: event.target.checked })}
          />
          Đặt làm địa chỉ mặc định
        </label>
        {form.error && <ErrorMessage>{form.error}</ErrorMessage>}
      </div>
    </Modal>
  );
}
