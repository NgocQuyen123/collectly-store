"use client";

import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { CategoryImage } from "./components/category-image";
import { useCategories } from "./hooks/useCategories";
// Turbopack của dự án xuất CSS dạng global, không có export CSS Module.
import "./category-list.css";

/** Dải danh mục cuộn ngang, mỗi mục dẫn tới /products?category=… */
export function CategoryList() {
  const { categories, error, loading } = useCategories();

  if (loading)
    return (
      <div role="status">
        <LoadingMessage />
      </div>
    );
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!categories.length)
    return (
      <EmptyState
        icon="◌"
        title="Danh mục đang được cập nhật"
        description="Quay lại sau để khám phá các bộ sưu tập mới."
      />
    );

  return (
    <ul className="collectly-category-list" aria-label="Danh mục sản phẩm" tabIndex={0}>
      {categories.map((category) => (
        <li className="collectly-category-item" key={category._id}>
          <Link className="collectly-category-link" href={`/products?category=${encodeURIComponent(category._id)}`}>
            <CategoryImage key={category.image} image={category.image} name={category.name} />
            <span className="collectly-category-name">{category.name}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
