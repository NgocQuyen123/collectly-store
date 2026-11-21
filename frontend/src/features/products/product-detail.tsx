"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { getProduct } from "./api";
import type { Product } from "./types";

const money = new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND", maximumFractionDigits: 0 });

export function ProductDetail() {
  const params = useParams<{ id: string }>();
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState("");
  useEffect(() => { getProduct(params.id).then(setProduct).catch((e: Error) => setError(e.message)); }, [params.id]);
  if (error) return <ErrorMessage>{error}</ErrorMessage>;
  if (!product) return <LoadingMessage />;
  const lowest = Math.min(...product.variants.map((variant) => variant.price));
  const category = typeof product.categoryId === "string" ? "Công nghệ" : product.categoryId.name;
  return <div className="detail-layout"><div className="detail-art"><span className="detail-orbit" /><span>{product.name.slice(0, 1).toUpperCase()}</span></div><div className="detail-copy"><Link className="back-link" href="/products">← Tất cả sản phẩm</Link><span className="eyebrow">{category}</span><h1>{product.name}</h1><p className="detail-price">{money.format(lowest)}</p><p className="detail-description">{product.description || "Thiết kế tinh tế và hiệu năng đáng tin cậy, được tuyển chọn bởi Collectly."}</p><div className="detail-divider"/><span className="eyebrow">CÁC PHIÊN BẢN</span><div className="variant-list">{product.variants.map((variant) => <div className="variant-row" key={variant.sku}><span><strong>{variant.color || variant.storage || variant.sku}</strong><small>Mã sản phẩm: {variant.sku}</small></span><span><strong>{money.format(variant.price)}</strong><small>{variant.stock > 0 ? `Còn ${variant.stock} sản phẩm` : "Tạm hết hàng"}</small></span></div>)}</div><button className="button button-primary button-wide" disabled>Liên hệ để đặt hàng</button><p className="muted detail-note">Giỏ hàng sẽ sớm có mặt tại Collectly.</p></div></div>;
}
