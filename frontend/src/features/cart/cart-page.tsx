"use client";

import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, InfoMessage, LoadingMessage } from "@/components/feedback";
import { money } from "@/lib/format";
import { checkoutHref, lineKey } from "./cart-lines";
import { CartLineRow } from "./components/cart-line-row";
import { CouponForm } from "./components/coupon-form";
import { useCart } from "./hooks/useCart";

/** Trang giỏ hàng (UC14). */
export function CartPage() {
  const state = useCart();
  const { cart } = state;

  if (!state.loggedIn)
    return (
      <main className="page-narrow section">
        <EmptyState
          icon="🛍"
          title="Đăng nhập để xem giỏ hàng"
          description="Giỏ hàng được lưu theo tài khoản để bạn mua sắm trên mọi thiết bị."
          action={{ label: "Đăng nhập", href: "/dang-nhap?next=/gio-hang" }}
        />
      </main>
    );
  if (state.loadError)
    return (
      <main className="page-narrow section">
        <ErrorMessage>{state.loadError}</ErrorMessage>
      </main>
    );
  if (!cart)
    return (
      <main className="page-narrow section">
        <LoadingMessage label="Đang tải giỏ hàng…" />
      </main>
    );
  if (!cart.items.length)
    return (
      <main className="page-narrow section">
        <EmptyState
          icon="🛍"
          title="Giỏ hàng của bạn đang trống"
          description="Khám phá sản phẩm và thêm món bạn yêu thích vào giỏ."
          action={{ label: "Tiếp tục mua sắm", href: "/cua-hang" }}
        />
      </main>
    );

  const selectedSubtotal = state.selected.reduce((sum, line) => sum + line.lineTotal, 0);
  const allSelectable = cart.items.filter((line) => line.available);
  const allSelected = state.selected.length === allSelectable.length && allSelectable.length > 0;
  const discount = state.selected.length === allSelectable.length ? cart.discount : 0;

  return (
    <main className="page-shell section">
      <header className="page-heading">
        <h1>Giỏ hàng của bạn có tổng {money.format(cart.total)}.</h1>
        <p>Miễn phí giao hàng cho các đơn đủ điều kiện. Phí chính xác được tính ở bước thanh toán.</p>
      </header>
      {cart.notice && <InfoMessage>{cart.notice}</InfoMessage>}
      {state.error && <ErrorMessage>{state.error}</ErrorMessage>}

      <div className="cart-layout">
        <section>
          <label className="check">
            <input type="checkbox" checked={allSelected} onChange={state.toggleAll} />
            Chọn tất cả ({allSelectable.length})
          </label>
          {cart.items.map((line) => (
            <CartLineRow
              key={lineKey(line)}
              line={line}
              selected={state.isSelected(line)}
              busy={state.busyKey === lineKey(line)}
              onToggle={() => state.toggleLine(line)}
              onQuantity={(quantity) => void state.setQuantity(line, quantity)}
              onRemove={() => void state.remove(line)}
            />
          ))}
        </section>

        <aside className="summary" aria-label="Tóm tắt giỏ hàng">
          <CouponForm
            coupon={cart.coupon}
            busy={state.busyKey === "coupon"}
            onApply={(code) => void state.applyCoupon(code)}
            onRemove={() => void state.removeCoupon()}
          />
          <div className="summary-row">
            <span>Tạm tính ({state.selected.reduce((sum, line) => sum + line.quantity, 0)} sản phẩm)</span>
            <span>{money.format(selectedSubtotal)}</span>
          </div>
          {discount > 0 && (
            <div className="summary-row discount">
              <span>Giảm giá</span>
              <span>−{money.format(discount)}</span>
            </div>
          )}
          <div className="summary-row">
            <span>Vận chuyển</span>
            <span className="muted">Tính ở bước sau</span>
          </div>
          <div className="summary-total">
            <span>Tổng</span>
            <span>{money.format(Math.max(0, selectedSubtotal - discount))}</span>
          </div>
          {state.selected.length === 0 ? (
            <button type="button" className="button button-primary button-wide" disabled>
              Chọn sản phẩm để thanh toán
            </button>
          ) : (
            <Link className="button button-primary button-wide" href={checkoutHref(state.selected)}>
              Thanh toán
            </Link>
          )}
          <Link className="text-link small" href="/cua-hang">
            ‹ Tiếp tục mua sắm
          </Link>
        </aside>
      </div>
    </main>
  );
}
