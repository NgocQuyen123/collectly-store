"use client";

import Link from "next/link";
import { useState } from "react";
import { categoryPath, type Category } from "@/features/categories/types";
import { ErrorMessage } from "@/components/feedback";
import { Img } from "@/components/ui/img";
import { useStoreCategories } from "../hooks/useStoreCategories";
import { CardScroller } from "./card-scroller";

/** Hàng danh mục có ảnh nhỏ ngay dưới tiêu đề trang Cửa Hàng, lấy danh mục gốc từ database. */
export function ProductNav() {
  const { categories, error } = useStoreCategories();
  return <StoreCategoryNav categories={categories} error={error} />;
}

type NavProps = { categories: Category[]; error?: string };

/** Dải danh mục cuộn ngang (ảnh + tên), mỗi mục dẫn tới trang danh mục `/cua-hang/<slug>`. */
function StoreCategoryNav({ categories, error }: NavProps) {
  if (error) {
    return (
      <div className="store-nav store-nav-error">
        <ErrorMessage>{error}</ErrorMessage>
      </div>
    );
  }
  if (!categories.length) return null;
  return (
    <nav className="store-nav" aria-label="Danh mục sản phẩm">
      <CardScroller label="Danh mục sản phẩm">
        {categories.map((category) => (
          <Link
            key={category._id}
            className="store-nav-item"
            href={categoryPath(category)}
          >
            <NavThumb category={category} />
            <span>{category.name}</span>
          </Link>
        ))}
      </CardScroller>
    </nav>
  );
}

/** Ảnh danh mục; chưa có ảnh hoặc ảnh lỗi thì hiện chữ cái đầu. */
function NavThumb({ category }: { category: Category }) {
  const [failed, setFailed] = useState(false);
  if (category.image && !failed) {
    return <Img className="store-nav-thumb" src={category.image} alt="" onError={() => setFailed(true)} />;
  }
  return (
    <span className="store-nav-thumb store-nav-fallback" aria-hidden="true">
      {category.name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "?"}
    </span>
  );
}
