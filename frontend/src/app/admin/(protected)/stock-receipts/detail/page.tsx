import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { Suspense } from "react";
import { AdminStockReceiptDetail } from "@/features/admin/purchasing/admin-stock-receipt-detail";

export default function AdminStockReceiptDetailPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminStockReceiptDetail />
    </Suspense>
  );
}
