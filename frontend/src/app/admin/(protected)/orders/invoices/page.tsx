import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminInvoices } from "@/features/admin/invoices/admin-invoices";

export default function AdminInvoicesPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminInvoices />
    </Suspense>
  );
}
