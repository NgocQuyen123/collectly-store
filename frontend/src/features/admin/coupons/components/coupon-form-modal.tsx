"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { createCoupon, updateCoupon } from "../api";
import { couponToForm, formToCouponInput, validateCoupon, type CouponForm } from "../coupon-model";
import type { Coupon } from "../types";

type Props = { coupon: Coupon | null; onClose: () => void; onSaved: (message: string) => void };

const numberInput = (value: number, onChange: (value: number) => void, step = "1000") => (
  <input
    type="number"
    min="0"
    step={step}
    className={adminFieldClassName}
    value={value || ""}
    onChange={(event) => onChange(Math.max(0, Number(event.target.value)))}
  />
);

/** Tạo / sửa mã giảm giá (UC35). */
export function CouponFormModal({ coupon, onClose, onSaved }: Props) {
  const [form, setForm] = useState<CouponForm>(() => couponToForm(coupon));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const patch = (change: Partial<CouponForm>) => setForm((current) => ({ ...current, ...change }));

  async function submit() {
    const problem = validateCoupon(form);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const input = formToCouponInput(form);
      if (coupon) await updateCoupon(coupon._id, input);
      else await createCoupon(input);
      onSaved(coupon ? `Đã cập nhật mã ${input.code}.` : `Đã tạo mã ${input.code}.`);
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu mã giảm giá."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal
      wide
      title={coupon ? `Sửa mã ${coupon.code}` : "Thêm mã giảm giá"}
      onClose={onClose}
      footer={
        <>
          <button type="button" className={adminSecondaryButtonClassName} onClick={onClose}>
            Đóng
          </button>
          <button type="button" className={adminPrimaryButtonClassName} disabled={busy} onClick={() => void submit()}>
            {busy ? "Đang lưu…" : "Lưu"}
          </button>
        </>
      }
    >
      {error && <p className="border-l-4 border-[#d63638] bg-[#fcf0f1] px-3 py-2">{error}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Mã *" hint="Khách nhập mã này ở giỏ hàng.">
          <input
            className={`${adminFieldClassName} font-mono uppercase`}
            value={form.code}
            maxLength={30}
            onChange={(event) => patch({ code: event.target.value.toUpperCase().replace(/\s/g, "") })}
          />
        </AdminField>
        <AdminField label="Mô tả">
          <input className={adminFieldClassName} value={form.description} maxLength={300} onChange={(event) => patch({ description: event.target.value })} />
        </AdminField>
        <AdminField label="Loại giảm">
          <select className={adminFieldClassName} value={form.type} onChange={(event) => patch({ type: event.target.value as CouponForm["type"] })}>
            <option value="percent">Phần trăm (%)</option>
            <option value="fixed">Số tiền cố định (VNĐ)</option>
          </select>
        </AdminField>
        <AdminField label={form.type === "percent" ? "Giá trị (%) *" : "Giá trị (VNĐ) *"}>
          {numberInput(form.value, (value) => patch({ value }), form.type === "percent" ? "1" : "1000")}
        </AdminField>
        {form.type === "percent" && (
          <AdminField label="Giảm tối đa (VNĐ)" hint="Để trống = không giới hạn.">
            {numberInput(form.maxDiscount, (maxDiscount) => patch({ maxDiscount }))}
          </AdminField>
        )}
        <AdminField label="Đơn tối thiểu (VNĐ)">{numberInput(form.minOrderValue, (minOrderValue) => patch({ minOrderValue }))}</AdminField>
        <AdminField label="Bắt đầu">
          <input type="date" className={adminFieldClassName} value={form.startsAt} onChange={(event) => patch({ startsAt: event.target.value })} />
        </AdminField>
        <AdminField label="Kết thúc">
          <input type="date" className={adminFieldClassName} value={form.endsAt} onChange={(event) => patch({ endsAt: event.target.value })} />
        </AdminField>
        <AdminField label="Tổng lượt dùng" hint="Để trống = không giới hạn.">
          {numberInput(form.totalLimit, (totalLimit) => patch({ totalLimit }), "1")}
        </AdminField>
        <AdminField label="Lượt dùng mỗi khách">{numberInput(form.perUserLimit, (perUserLimit) => patch({ perUserLimit }), "1")}</AdminField>
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={form.isActive} onChange={(event) => patch({ isActive: event.target.checked })} />
        Kích hoạt
      </label>
    </AdminModal>
  );
}
