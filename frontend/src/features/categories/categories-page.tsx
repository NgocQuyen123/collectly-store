"use client";

import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { CategoryImage } from "./components/category-image";
import { useCategories } from "./hooks/useCategories";
import { categoryPath } from "./types";

/** Tất cả danh mục, nhóm theo danh mục gốc. */
export function CategoriesPage() {
  const { categories, roots, error, loading } = useCategories();
  return (
    <main className="page-shell section">
      <header className="page-heading">
        <p className="eyebrow">Danh mục</p>
        <h1>
          Tìm theo nhu cầu. <span className="headline-soft">Mọi thứ bạn cần, gọn trong một chỗ.</span>
        </h1>
      </header>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {loading && <LoadingMessage />}
      {!loading && !error && roots.length === 0 && (
        <EmptyState icon="◌" title="Danh mục đang được cập nhật" description="Quay lại sau để khám phá sản phẩm mới." />
      )}
      {roots.map((root) => {
        const children = categories.filter((category) => category.parentId === root._id);
        return (
          <section key={root._id} className="section" style={{ paddingTop: 0 }}>
            <div className="row-between">
              <h2 className="section-title">{root.name}</h2>
              <Link className="text-link" href={categoryPath(root)}>
                Xem tất cả ›
              </Link>
            </div>
            {children.length > 0 && (
              <nav className="category-strip">
                {children.map((child) => (
                  <Link key={child._id} className="category-chip" href={categoryPath(child)}>
                    <CategoryImage image={child.image} name={child.name} />
                    {child.name}
                  </Link>
                ))}
              </nav>
            )}
          </section>
        );
      })}
    </main>
  );
}
