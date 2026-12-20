import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminCod } from "@/features/admin/cod/admin-cod";

export default function AdminCodPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminCod />
    </Suspense>
  );
}
