import { Suspense } from "react";
import { AdminPageLoading } from "@/features/admin/components/admin-page-loading";
import { AdminProducts } from "@/features/admin/products/admin-products";

/** Trang danh sách sản phẩm; `?edit=<id>` mở form sửa sản phẩm đó ngay trên trang này. */
export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminPageLoading />}>
      <AdminProducts initialMode="list" />
    </Suspense>
  );
}
