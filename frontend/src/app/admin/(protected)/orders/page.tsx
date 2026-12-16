import { Suspense } from "react";
import { AdminOrders } from "@/features/admin/orders/admin-orders";

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrders />
    </Suspense>
  );
}
