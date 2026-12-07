"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getAdminCategories, getAdminProducts } from "../api";

/** Tải số liệu tổng quan và cung cấp lối tắt đến các khu vực quản trị. */
export function AdminDashboard() {
  const [counts, setCounts] = useState<{ products: number; categories: number } | null>(null);
  const [error, setError] = useState("");

  /** Đọc số lượng sản phẩm và danh mục từ các API hiện có. */
  useEffect(() => {
    Promise.all([getAdminProducts(), getAdminCategories()])
      .then(([products, categories]) => setCounts({ products: products.length, categories: categories.length }))
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu."));
  }, []);

  const cards = [
    { label: "Sản phẩm đang hiển thị", value: counts?.products, href: "/admin/products", action: "Quản lý sản phẩm" },
    { label: "Danh mục", value: counts?.categories, href: "/admin/categories", action: "Quản lý danh mục" },
  ];

  return (
    <div className="w-full">
      <div className="mb-6 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Bảng tin</h1>
        <p className="mt-1 text-[13px] text-[#50575e]">Quản lý nội dung và danh mục của cửa hàng.</p>
      </div>

      {error && (
        <p className="mb-5 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{error}</p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        {cards.map((card) => (
          <article className="border border-[#c3c4c7] bg-white" key={card.label}>
            <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[14px] font-semibold">{card.label}</h2>
            <div className="flex items-end justify-between gap-4 px-4 py-4">
              <p className="text-3xl font-medium">{card.value ?? "—"}</p>
              <Link className="text-[13px] text-[#2271b1] hover:text-[#135e96] hover:underline" href={card.href}>
                {card.action} →
              </Link>
            </div>
          </article>
        ))}
      </div>

      <section className="mt-7 border border-[#c3c4c7] bg-white">
        <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[14px] font-semibold">Bắt đầu quản lý</h2>
        <div className="p-4">
          <p className="text-[13px] leading-6 text-[#50575e]">
            Thêm danh mục trước, sau đó tạo sản phẩm và gán sản phẩm vào danh mục tương ứng.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:border-[#135e96] hover:bg-[#135e96]"
              href="/admin/products"
            >
              Quản lý sản phẩm
            </Link>
            <Link
              className="rounded-[3px] border border-[#2271b1] bg-white px-3 py-1.5 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]"
              href="/admin/categories"
            >
              Quản lý danh mục
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
