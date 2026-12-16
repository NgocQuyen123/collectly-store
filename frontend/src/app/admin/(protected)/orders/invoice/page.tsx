import { Suspense } from "react";
import { AdminInvoice } from "@/features/admin/orders/admin-invoice";

export default function AdminInvoicePage() {
  return (
    <Suspense fallback={null}>
      <AdminInvoice />
    </Suspense>
  );
}
