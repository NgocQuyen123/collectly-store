import { money } from "@/lib/format";
import type { Product } from "./types";

/** Số cột so sánh tối đa (giống trang so sánh của Apple: 3 cột trên máy tính). */
export const COMPARE_SLOTS = 3;

export type CompareRow = { key: string; label: string; values: string[] };
export type CompareSection = { title: string; rows: CompareRow[] };

export function lowestPrice(product: Product): number | null {
  return product.variants.length ? Math.min(...product.variants.map((variant) => variant.price)) : null;
}

export function priceText(product: Product): string {
  const price = lowestPrice(product);
  return price === null ? "Chưa có giá" : `Từ ${money.format(price)}`;
}

/** Các màu khác nhau của sản phẩm (để vẽ chấm màu dưới ảnh). */
export function productColors(product: Product): { name: string; hex: string }[] {
  const seen = new Map<string, { name: string; hex: string }>();
  for (const variant of product.variants) {
    const color = variant.color;
    if (color?.name && !seen.has(color.name)) seen.set(color.name, { name: color.name, hex: color.hex });
  }
  return [...seen.values()];
}

export function productImage(product: Product): string | undefined {
  return product.coverImage || product.variants.find((variant) => variant.color?.images?.[0])?.color.images[0]?.url;
}

function uniqueJoin(values: (string | undefined)[]): string {
  return [...new Set(values.filter((value): value is string => Boolean(value?.trim())))].join(", ");
}

function brandName(product: Product): string {
  const brand = product.brandId;
  return brand && typeof brand === "object" ? brand.name : "";
}

function ratingText(product: Product): string {
  return product.ratingCount ? `${(product.ratingAvg ?? 0).toFixed(1)} / 5 (${product.ratingCount} đánh giá)` : "";
}

/** Giá trị của từng cột; cột trống (chưa chọn sản phẩm) là chuỗi rỗng. */
function valuesOf(products: (Product | null)[], read: (product: Product) => string): string[] {
  return products.map((product) => (product ? read(product) : ""));
}

function row(key: string, label: string, values: string[]): CompareRow | null {
  return values.some((value) => value.trim()) ? { key, label, values } : null;
}

/** Gom dữ liệu các sản phẩm thành các nhóm hàng để vẽ bảng so sánh. */
export function buildCompareSections(products: (Product | null)[]): CompareSection[] {
  const overview = [
    row("price", "Giá", valuesOf(products, priceText)),
    row("brand", "Thương hiệu", valuesOf(products, brandName)),
    row(
      "colors",
      "Màu sắc",
      valuesOf(products, (product) => uniqueJoin(product.variants.map((v) => v.color?.name))),
    ),
    row(
      "storage",
      "Dung lượng",
      valuesOf(products, (product) => uniqueJoin(product.variants.map((v) => v.options?.storage))),
    ),
    row("rating", "Đánh giá", valuesOf(products, ratingText)),
  ].filter((item): item is CompareRow => item !== null);

  const specNames = new Map<string, string>();
  for (const product of products) {
    for (const spec of product?.specs ?? []) {
      const key = spec.name.trim().toLowerCase();
      if (key && !specNames.has(key)) specNames.set(key, spec.name.trim());
    }
  }
  const specs = [...specNames.entries()]
    .map(([key, label]) =>
      row(
        `spec:${key}`,
        label,
        valuesOf(
          products,
          (product) => product.specs?.find((spec) => spec.name.trim().toLowerCase() === key)?.value ?? "",
        ),
      ),
    )
    .filter((item): item is CompareRow => item !== null);

  return [
    { title: "Tổng quan", rows: overview },
    { title: "Thông số kỹ thuật", rows: specs },
  ].filter((section) => section.rows.length > 0);
}
