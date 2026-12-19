import { Suspense } from "react";
import { AdminOrderEdit } from "@/features/admin/orders/admin-order-edit";

export default function AdminOrderEditPage() {
  return (
    <Suspense fallback={null}>
      <AdminOrderEdit />
    </Suspense>
  );
}
