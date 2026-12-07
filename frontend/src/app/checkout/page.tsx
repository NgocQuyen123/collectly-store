import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { CheckoutPage } from "@/features/payments/checkout-page";

export default function CheckoutRoute() {
  return (
    <main className="page-shell">
      <div className="page-heading">
        <div>
          <span className="eyebrow">COLLECTLY CHECKOUT</span>
          <h1>Thanh toán đơn hàng</h1>
        </div>
        <p>Chọn địa chỉ, dịch vụ giao hàng ViettelPost và phương thức thanh toán.</p>
      </div>
      <Suspense fallback={<LoadingMessage />}>
        <CheckoutPage />
      </Suspense>
    </main>
  );
}
