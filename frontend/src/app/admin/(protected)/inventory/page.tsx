import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminInventory } from "@/features/admin/inventory/admin-inventory";

export default function Page() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminInventory />
    </Suspense>
  );
}
