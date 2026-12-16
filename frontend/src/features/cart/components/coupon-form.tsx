"use client";

import { useState } from "react";
import { money } from "@/lib/format";
import type { CartCoupon } from "../types";

type Props = { coupon: CartCoupon | null; busy: boolean; onApply: (code: string) => void; onRemove: () => void };

/** Nhập / gỡ mã giảm giá (UC16). */
export function CouponForm({ coupon, busy, onApply, onRemove }: Props) {
  const [code, setCode] = useState("");
  if (coupon)
    return (
      <div className="stack" style={{ gap: 4 }}>
        <div className="row-between small">
          <span>
            Mã <strong>{coupon.code}</strong>
            {coupon.discount > 0 && ` · giảm ${money.format(coupon.discount)}`}
          </span>
          <button type="button" className="text-link" disabled={busy} onClick={onRemove}>
            Gỡ mã
          </button>
        </div>
        {coupon.error && <span className="field-error">{coupon.error}</span>}
      </div>
    );
  return (
    <form
      className="coupon-form"
      onSubmit={(event) => {
        event.preventDefault();
        if (code.trim()) onApply(code.trim());
      }}
    >
      <input
        className="input"
        placeholder="Mã giảm giá"
        aria-label="Mã giảm giá"
        maxLength={30}
        value={code}
        onChange={(event) => setCode(event.target.value.toUpperCase())}
      />
      <button type="submit" className="button button-secondary button-small" disabled={busy || !code.trim()}>
        Áp dụng
      </button>
    </form>
  );
}
