"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { getCategories } from "./api";
import type { Category } from "./types";
// The project's Turbopack rule emits CSS as global styles, without CSS Module exports.
import "./category-list.css";

function CategoryImage({ image, name }: { image?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="collectly-category-visual">
      {image && !failed ? (
        // Use the remote URL directly without changing the shared Next.js image configuration.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" width={160} height={160} loading="lazy" onError={() => setFailed(true)} className="collectly-category-image" />
      ) : (
        <span className="collectly-category-placeholder" aria-hidden="true">{name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "?"}</span>
      )}
    </span>
  );
}

export function CategoryList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getCategories()
      .then((data) => { if (active) setCategories(data); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : "Không tải được danh mục."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  if (loading) return <div role="status"><LoadingMessage /></div>;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!categories.length) return <div className="empty-state"><span>◌</span><h2>Danh mục đang được cập nhật</h2><p>Quay lại sau để khám phá các bộ sưu tập mới.</p></div>;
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
