import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminInvoice } from "@/features/admin/invoices/admin-invoice";

export default function AdminInvoicePage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminInvoice />
    </Suspense>
  );
}
