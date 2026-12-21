import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { PaymentPage } from "@/features/payments/payment-page";

export default function Page() {
  return (
    <Suspense fallback={<LoadingMessage />}>
      <PaymentPage />
    </Suspense>
  );
}
