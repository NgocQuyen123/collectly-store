import { AdminProducts } from "@/features/admin/admin-products";

/** Trang biểu mẫu thêm sản phẩm mới trong khu vực quản trị. */
export default function AdminProductNewPage() {
  return <AdminProducts initialMode="create" />;
}
