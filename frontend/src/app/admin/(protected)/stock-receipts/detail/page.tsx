import { Suspense } from "react";
import { AdminStockReceiptDetail } from "@/features/admin/purchasing/admin-stock-receipt-detail";

export default function AdminStockReceiptDetailPage() {
  return (
    <Suspense fallback={null}>
      <AdminStockReceiptDetail />
    </Suspense>
  );
}
