"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { AdminField } from "../../components/admin-field";
import { AdminModal } from "../../components/admin-modal";
import { adminFieldClassName, adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { createShippingRule, updateShippingRule } from "../api";
import { formToRuleInput, ruleToForm, validateRule, type RuleFormState } from "../rule-form-model";
import type { ShippingRule } from "../types";
import { AreaPicker } from "./area-picker";

type Props = { rule: ShippingRule | null; onClose: () => void; onSaved: (message: string) => void };

/** Tạo / sửa chương trình miễn phí vận chuyển. Sửa chỉ ảnh hưởng đơn đặt sau đó. */
export function RuleFormModal({ rule, onClose, onSaved }: Props) {
  const [form, setForm] = useState<RuleFormState>(() => ruleToForm(rule));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const patch = (change: Partial<RuleFormState>) => setForm((current) => ({ ...current, ...change }));

  async function submit() {
    const problem = validateRule(form);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const input = formToRuleInput(form);
      if (rule) await updateShippingRule(rule._id, input);
      else await createShippingRule(input);
      onSaved(rule ? "Đã cập nhật chương trình. Thay đổi áp dụng cho đơn đặt từ bây giờ." : "Đã tạo chương trình miễn phí vận chuyển.");
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu chương trình."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminModal
      wide
      title={rule ? "Sửa chương trình miễn phí vận chuyển" : "Thêm chương trình miễn phí vận chuyển"}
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
      <AdminField label="Tên chương trình *">
        <input className={adminFieldClassName} value={form.name} maxLength={150} onChange={(event) => patch({ name: event.target.value })} />
      </AdminField>
      <div className="grid gap-3 sm:grid-cols-2">
        <AdminField label="Giá trị đơn tối thiểu (VNĐ)" hint="0 = mọi đơn hàng.">
          <input
            type="number"
            min="0"
            step="1000"
            className={adminFieldClassName}
            value={form.minOrderValue || ""}
            onChange={(event) => patch({ minOrderValue: Math.max(0, Number(event.target.value)) })}
          />
        </AdminField>
        <AdminField label="Giảm tối đa (VNĐ)" hint="Để trống = miễn phí toàn bộ phí ship.">
          <input
            type="number"
            min="0"
            step="1000"
            className={adminFieldClassName}
            value={form.maxDiscount || ""}
            onChange={(event) => patch({ maxDiscount: Math.max(0, Number(event.target.value)) })}
          />
        </AdminField>
        <AdminField label="Bắt đầu">
          <input type="date" className={adminFieldClassName} value={form.startsAt} onChange={(event) => patch({ startsAt: event.target.value })} />
        </AdminField>
        <AdminField label="Kết thúc">
          <input type="date" className={adminFieldClassName} value={form.endsAt} onChange={(event) => patch({ endsAt: event.target.value })} />
        </AdminField>
      </div>
      <div>
        <span className="mb-1 block text-[13px] font-semibold">Khu vực áp dụng *</span>
        <AreaPicker areas={form.areas} onChange={(areas) => patch({ areas })} />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={form.isActive} onChange={(event) => patch({ isActive: event.target.checked })} />
        Kích hoạt ngay
      </label>
    </AdminModal>
  );
}
