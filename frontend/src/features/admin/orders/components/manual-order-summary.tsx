"use client";

import { money } from "@/lib/format";
import { MetaBox } from "../../components/meta-box";
import { adminPrimaryButtonClassName } from "../../components/form-styles";
import type { ManualOrderQuote } from "../types";
import { InfoRow } from "./info-row";

const FEE_SOURCE_TEXT = {
  viettelpost: "theo bảng giá ViettelPost",
  fallback: "phí mặc định (không tra được ViettelPost)",
  none: "",
} as const;

/** Cột tóm tắt tiền của đơn tạo tay + nút tạo đơn. */
export function ManualOrderSummary({
  quote,
  loading,
  error,
  pickup,
  overridingFee,
  expectedStatus,
  busy,
  missing,
  onSubmit,
}: {
  quote?: ManualOrderQuote;
  loading: boolean;
  error?: string;
  pickup: boolean;
  overridingFee: boolean;
  expectedStatus: string;
  busy: boolean;
  /** Đang thiếu gì để tính tiền (chưa có sản phẩm, địa chỉ chưa đủ…). */
  missing?: string;
  onSubmit: () => void;
}) {
  return (
    <MetaBox
      title="Tổng tiền"
      footer={
        <button type="button" className={`${adminPrimaryButtonClassName} w-full`} disabled={busy} onClick={onSubmit}>
          {busy ? "Đang tạo đơn…" : "Tạo đơn hàng"}
        </button>
      }
    >
      <div className="text-[13px]" style={{ opacity: loading ? 0.6 : 1 }}>
        {missing && !quote && <p className="text-[#646970]">{missing}</p>}
        {error && <p className="mb-2 text-[#d63638]">{error}</p>}
        {quote && (
          <>
            <InfoRow label="Tiền hàng">{money.format(quote.subtotal)}</InfoRow>
            {quote.discount > 0 && <InfoRow label="Giảm giá">−{money.format(quote.discount)}</InfoRow>}
            <InfoRow label="Phí vận chuyển">
              {pickup ? "Không tính (nhận tại cửa hàng)" : money.format(quote.shippingFee)}
            </InfoRow>
            {!pickup && overridingFee && quote.quotedShippingFee !== quote.shippingFee && (
              <p className="text-right text-[12px] text-[#646970]">
                Hệ thống tính {money.format(quote.quotedShippingFee)}, đang dùng phí nhập tay
              </p>
            )}
            {!pickup && !overridingFee && FEE_SOURCE_TEXT[quote.shippingFeeSource] && (
              <p className="text-right text-[12px] text-[#646970]">
                {FEE_SOURCE_TEXT[quote.shippingFeeSource]}
                {quote.shippingRule ? ` · áp dụng "${quote.shippingRule.name}"` : ""}
              </p>
            )}
            <div className="mt-2 border-t border-[#dcdcde] pt-2">
              <InfoRow label="Khách cần trả">
                <strong className="text-[16px]">{money.format(quote.total)}</strong>
              </InfoRow>
            </div>
          </>
        )}
        <p className="mt-3 text-[12px] text-[#646970]">
          Trạng thái sau khi tạo: <strong className="text-[#1d2327]">{expectedStatus}</strong>. Giá lấy theo giá bán
          hiện tại; hàng được trừ kho ngay khi tạo đơn.
        </p>
      </div>
    </MetaBox>
  );
}
