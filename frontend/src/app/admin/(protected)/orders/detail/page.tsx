import { Suspense } from "react";
import { AdminOrderDetail } from "@/features/admin/orders/admin-order-detail";

export default function AdminOrderDetailPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrderDetail />
    </Suspense>
  );
}
