import { AdminProducts } from "@/features/admin/products/admin-products";

/** Trang danh sách toàn bộ sản phẩm trong khu vực quản trị. */
export default function AdminProductsPage() {
  return <AdminProducts initialMode="list" />;
}
