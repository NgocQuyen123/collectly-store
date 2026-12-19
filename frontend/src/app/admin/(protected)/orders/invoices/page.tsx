import { Suspense } from "react";
import { AdminInvoices } from "@/features/admin/invoices/admin-invoices";

export default function AdminInvoicesPage() {
  return (
    <Suspense fallback={null}>
      <AdminInvoices />
    </Suspense>
  );
}
