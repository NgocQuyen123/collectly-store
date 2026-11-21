"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { getProducts } from "./api";
import type { Product } from "./types";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function ProductList() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const category = new URLSearchParams(window.location.search).get("category") ?? undefined;
    getProducts(category).then(setProducts).catch((e: Error) => setError(e.message)).finally(() => setLoading(false));
  }, []);
  return <>
    {loading && <LoadingMessage />}
    {error && <ErrorMessage>{error}</ErrorMessage>}
    {!loading && !error && products.length === 0 && <div className="empty-state"><span>✳</span><h2>Chưa có sản phẩm</h2><p>Sản phẩm sẽ xuất hiện tại đây khi được thêm vào cửa hàng.</p></div>}
    <div className="product-grid">
      {products.map((product) => {
        const prices = product.variants.map((variant) => variant.price);
        const minPrice = Math.min(...prices);
        return <article className="product-card" key={product._id}>
          <div className="product-visual"><span className="product-orbit" /><span className="product-glyph">{product.name.slice(0, 1).toUpperCase()}</span><span className="product-tag">COLLECTLY SELECT</span></div>
          <div className="product-info"><span className="eyebrow">{typeof product.categoryId === "string" ? "Công nghệ" : product.categoryId?.name ?? "Công nghệ"}</span><h2>{product.name}</h2><p>{product.description || "Thiết kế tinh tế. Công nghệ vượt trội."}</p><div className="product-bottom"><strong>{money.format(minPrice)}</strong><Link href={`/products/${product._id}`} aria-label={`Xem ${product.name}`}>↗</Link></div></div>
        </article>;
      })}
    </div>
  </>;
}
