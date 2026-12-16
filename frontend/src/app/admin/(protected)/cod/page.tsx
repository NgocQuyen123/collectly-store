import { Suspense } from "react";
import { AdminCod } from "@/features/admin/cod/admin-cod";

export default function AdminCodPage() {
  return (
    <Suspense fallback={null}>
      <AdminCod />
    </Suspense>
  );
}
