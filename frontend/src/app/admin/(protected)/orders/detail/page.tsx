import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminOrderDetail } from "@/features/admin/orders/admin-order-detail";

export default function AdminOrderDetailPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminOrderDetail />
    </Suspense>
  );
}
