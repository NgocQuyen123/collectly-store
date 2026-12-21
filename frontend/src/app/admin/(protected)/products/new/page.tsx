import { Suspense } from "react";
import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { AdminProducts } from "@/features/admin/products/admin-products";

/** Trang biểu mẫu thêm sản phẩm mới trong khu vực quản trị. */
export default function AdminProductNewPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminProducts initialMode="create" />
    </Suspense>
  );
}
