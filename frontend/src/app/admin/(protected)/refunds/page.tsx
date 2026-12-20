import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { AdminRefunds } from "@/features/admin/payments/admin-refunds";
import { Suspense } from "react";

export default function Page() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminRefunds />
    </Suspense>
  );
}
