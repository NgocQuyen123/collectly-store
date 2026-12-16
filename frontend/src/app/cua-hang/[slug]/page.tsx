import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { LoadingMessage } from "@/components/feedback";
import { getCategories } from "@/features/categories/api";
import { CategoryStorePage } from "@/features/store/category-store-page";

type Props = { params: Promise<{ slug: string }> };

/** Tiêu đề/mô tả SEO theo tên danh mục, vd "Mua Mac — Cửa Hàng Collectly Store". */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const slug = decodeURIComponent((await params).slug);
  const category = await getCategories()
    .then((categories) => categories.find((item) => item.slug === slug))
    .catch(() => undefined);
  if (!category) return { title: "Danh mục — Collectly Store" };
  return {
    title: `Mua ${category.name} — Cửa Hàng Collectly Store`,
    description: `Mua ${category.name} chính hãng tại Collectly Store: sản phẩm mới nhất, đủ màu, giá tốt và giao hàng tận nơi.`,
    alternates: { canonical: `/cua-hang/${encodeURIComponent(category.slug)}` },
  };
}

/** Metadata đọc `params` (dữ liệu lúc chạy) nên trang cần một điểm động để phần tĩnh vẫn dựng trước được. */
function DynamicMarker() {
  return (
    <Suspense>
      <Connection />
    </Suspense>
  );
}

async function Connection() {
  await connection();
  return null;
}

export default function Page() {
  return (
    <>
      <Suspense fallback={<LoadingMessage />}>
        <CategoryStorePage />
      </Suspense>
      <DynamicMarker />
    </>
  );
}
