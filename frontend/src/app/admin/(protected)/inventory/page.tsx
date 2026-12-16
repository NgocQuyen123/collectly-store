import { Suspense } from "react";
import { AdminInventory } from "@/features/admin/inventory/admin-inventory";

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdminInventory />
    </Suspense>
  );
}
