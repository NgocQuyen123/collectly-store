import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { CheckoutPage } from "@/features/payments/checkout-page";

export default function CheckoutRoute() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <CheckoutPage />
    </Suspense>
  );
}
