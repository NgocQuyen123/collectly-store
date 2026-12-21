import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminOrders } from "@/features/admin/orders/admin-orders";

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminOrders />
    </Suspense>
  );
}
