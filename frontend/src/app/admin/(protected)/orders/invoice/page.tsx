import { Suspense } from "react";
import { AdminInvoice } from "@/features/admin/invoices/admin-invoice";

export default function AdminInvoicePage() {
  return (
    <Suspense fallback={null}>
      <AdminInvoice />
    </Suspense>
  );
}
