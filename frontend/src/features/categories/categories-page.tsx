import { PageHeading } from "@/components/page-heading";
import { CategoryList } from "./category-list";

export function CategoriesPage() {
  return (
    <main className="page-shell">
      <PageHeading
        eyebrow="TÌM THEO SỞ THÍCH"
        title="Danh mục"
        description="Khám phá những điều bạn cần, theo cách dễ dàng hơn."
      />
      <CategoryList />
    </main>
  );
}
