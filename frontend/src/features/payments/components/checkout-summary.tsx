"use client";

import { useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { Img } from "@/components/ui/img";
import type { OrderQuote } from "@/features/orders/types";
import { money } from "@/lib/format";

type Props = {
  quote?: OrderQuote;
  quoteError?: string;
  loading: boolean;
  couponCode: string;
  onApplyCoupon: (code: string) => void;
  onRemoveCoupon: () => void;
  canSubmit: boolean;
  submitting: boolean;
  submitLabel: string;
  onSubmit: () => void;
};

/** Cột phải: sản phẩm, mã giảm giá, chi tiết tiền, nút đặt hàng. */
export function CheckoutSummary(props: Props) {
  const { quote } = props;
  const [code, setCode] = useState("");
  return (
    <aside className="summary" aria-label="Tóm tắt đơn hàng">
      <strong>Đơn hàng của bạn</strong>
      {props.quoteError && <ErrorMessage>{props.quoteError}</ErrorMessage>}
      {!quote && !props.quoteError && <LoadingMessage label="Đang tính tiền…" />}
      {quote?.items.map((item) => (
        <div key={`${item.productId}-${item.sku}`} className="order-line">
          {item.image ? <Img className="order-thumb" src={item.image} alt="" /> : <span className="order-thumb" />}
          <div style={{ flex: 1 }} className="small">
            <strong>{item.name}</strong>
            <div className="muted">
              {[item.color, item.storage].filter(Boolean).join(" · ")} × {item.quantity}
            </div>
          </div>
          <span className="small">{money.format(item.price * item.quantity)}</span>
        </div>
      ))}

      {props.couponCode ? (
        <div className="row-between small">
          <span>
            Mã <strong>{props.couponCode}</strong>
          </span>
          <button type="button" className="text-link" onClick={props.onRemoveCoupon}>
            Gỡ mã
          </button>
        </div>
      ) : (
        <form
          className="coupon-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (code.trim()) props.onApplyCoupon(code.trim());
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
          <button type="submit" className="button button-secondary button-small" disabled={!code.trim()}>
            Áp dụng
          </button>
        </form>
      )}
      {quote?.coupon?.error && <span className="field-error">{quote.coupon.error}</span>}

      {quote && (
        <div style={{ opacity: props.loading ? 0.5 : 1 }} className="stack">
          <div className="summary-row">
            <span>Tạm tính</span>
            <span>{money.format(quote.subtotal)}</span>
          </div>
          {quote.discount > 0 && (
            <div className="summary-row discount">
              <span>Giảm giá</span>
              <span>−{money.format(quote.discount)}</span>
            </div>
          )}
          <div className="summary-row">
            <span>Phí vận chuyển</span>
            <span>
              {quote.shippingDiscount > 0 && <del className="muted">{money.format(quote.shippingFeeOriginal)}</del>}{" "}
              {quote.shippingFee ? money.format(quote.shippingFee) : quote.shippingFeeSource === "none" ? "—" : "Miễn phí"}
            </span>
          </div>
          {quote.shippingRule && <span className="small text-success">Áp dụng: {quote.shippingRule.name}</span>}
          {quote.shippingFeeSource === "fallback" && (
            <span className="small muted">Phí vận chuyển ước tính theo khu vực.</span>
          )}
          <div className="summary-total">
            <span>Tổng cộng</span>
            <span>{money.format(quote.total)}</span>
          </div>
        </div>
      )}
      <button
        type="button"
        className="button button-primary button-wide"
        disabled={!props.canSubmit || props.submitting || props.loading}
        onClick={props.onSubmit}
      >
        {props.submitting ? "Đang đặt hàng…" : props.submitLabel}
      </button>
      <p className="small muted">Khi đặt hàng, bạn đồng ý với điều khoản mua hàng và chính sách đổi trả của Collectly.</p>
    </aside>
  );
}
