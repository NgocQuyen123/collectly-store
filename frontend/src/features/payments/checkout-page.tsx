"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { AddressStep } from "./components/address-step";
import { CheckoutSummary } from "./components/checkout-summary";
import { OrderPlaced } from "./components/order-placed";
import { PaymentStep } from "./components/payment-step";
import { ShippingStep } from "./components/shipping-step";
import { useCheckout } from "./hooks/useCheckout";

/** Trang thanh toán (UC15). */
export function CheckoutPage() {
  const checkout = useCheckout();
  const pathname = usePathname();
  const params = useSearchParams();
  const returnTo = `${pathname}?${params.toString()}`;

  if (checkout.codResult) return <OrderPlaced result={checkout.codResult} />;
  if (checkout.invalid)
    return (
      <main className="page-narrow section">
        <EmptyState
          icon="🛍"
          title="Chưa có sản phẩm để thanh toán"
          description="Hãy chọn sản phẩm trong giỏ hàng trước."
          action={{ label: "Mở giỏ hàng", href: "/gio-hang" }}
        />
      </main>
    );
  if (checkout.items.error)
    return (
      <main className="page-narrow section">
        <ErrorMessage>{checkout.items.error}</ErrorMessage>
      </main>
    );
  if (!checkout.items.ready || !checkout.address.loaded)
    return (
      <main className="page-narrow section">
        <LoadingMessage label="Đang chuẩn bị thanh toán…" />
      </main>
    );
  if (!checkout.items.items.length)
    return (
      <main className="page-narrow section">
        <EmptyState
          icon="🛍"
          title="Sản phẩm đã chọn không còn khả dụng"
          description="Có thể sản phẩm đã hết hàng hoặc đã được đặt. Kiểm tra lại giỏ hàng."
          action={{ label: "Mở giỏ hàng", href: "/gio-hang" }}
        />
      </main>
    );

  const quote = checkout.quote.data;
  return (
    <main className="page-shell section">
      <header className="page-heading">
        <h1>Thanh toán.</h1>
      </header>
      {checkout.error && <ErrorMessage>{checkout.error}</ErrorMessage>}
      <div className="checkout-layout">
        <div>
          <AddressStep
            addresses={checkout.address.addresses}
            selected={checkout.address.selected}
            onSelect={checkout.address.select}
            returnTo={returnTo}
          />
          <ShippingStep
            services={checkout.services}
            serviceCode={checkout.serviceCode}
            onSelect={checkout.setServiceCode}
            fallbackName={quote?.shipping?.serviceName}
            fallbackTime={quote?.shipping?.estimatedTime}
          />
          <PaymentStep
            value={checkout.paymentMethod}
            onChange={checkout.setPaymentMethod}
            note={checkout.note}
            onNote={checkout.setNote}
          />
        </div>
        <CheckoutSummary
          quote={quote}
          quoteError={checkout.quote.error}
          loading={checkout.quote.loading}
          couponCode={checkout.couponCode}
          onApplyCoupon={checkout.applyCoupon}
          onRemoveCoupon={checkout.removeCoupon}
          canSubmit={!!checkout.address.selected && !!quote && !quote.coupon?.error}
          submitting={checkout.submitting}
          submitLabel={checkout.paymentMethod === "bank" ? "Đặt hàng và thanh toán" : "Đặt hàng"}
          onSubmit={() => void checkout.placeOrder()}
        />
      </div>
    </main>
  );
}
