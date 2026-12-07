import { PageHeading } from "@/components/page-heading";
import { ProductList } from "./product-list";

export function ProductsPage() {
  return (
    <main className="page-shell">
      <PageHeading
        eyebrow="ĐƯỢC TUYỂN CHỌN CHO BẠN"
        title="Sản phẩm"
        description="Công nghệ tốt, lựa chọn có chủ đích."
      />
      <ProductList />
    </main>
  );
}
