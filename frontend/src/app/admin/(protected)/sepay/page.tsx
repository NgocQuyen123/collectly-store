import { Suspense } from "react";
import { AdminPaymentSettings } from "@/features/admin/payments/admin-payment-settings";

export default function AdminSepayPage() {
  return (
    <Suspense fallback={null}>
      <AdminPaymentSettings />
    </Suspense>
  );
}
