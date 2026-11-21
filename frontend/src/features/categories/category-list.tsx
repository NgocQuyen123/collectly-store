"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { getCategories } from "./api";
import type { Category } from "./types";

const icons = ["◉", "⌁", "▱", "✳", "◌", "⌘"];

export function CategoryList() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => { getCategories().then(setCategories).catch((e: Error) => setError(e.message)).finally(() => setLoading(false)); }, []);
  if (loading) return <LoadingMessage />;
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!categories.length) return <div className="empty-state"><span>◌</span><h2>Danh mục đang được cập nhật</h2><p>Quay lại sau để khám phá các bộ sưu tập mới.</p></div>;
  return <div className="category-grid">{categories.map((category, index) => <Link className="category-card" href={`/products?category=${category._id}`} key={category._id}><span className="category-index">0{index + 1}</span><span className="category-icon">{icons[index % icons.length]}</span><span className="category-name">{category.name}</span><span className="category-arrow">↗</span></Link>)}</div>;
}
