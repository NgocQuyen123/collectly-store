"use client";

import Link from "next/link";
import { useCategories } from "./hooks/useCategories";
import { categoryPath } from "./types";

/** Liên kết danh mục gốc trên thanh điều hướng. */
export function CategoryNavLinks({ max = 6 }: { max?: number }) {
  const { roots } = useCategories();
  return (
    <>
      {roots.slice(0, max).map((category) => (
        <Link key={category._id} href={categoryPath(category)}>
          {category.name}
        </Link>
      ))}
    </>
  );
}
