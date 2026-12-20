import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminOrderEdit } from "@/features/admin/orders/admin-order-edit";

export default function AdminOrderEditPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminOrderEdit />
    </Suspense>
  );
}
