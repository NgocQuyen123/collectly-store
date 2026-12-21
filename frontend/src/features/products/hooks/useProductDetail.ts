"use client";

import { useEffect, useState } from "react";
import { rememberProduct } from "@/lib/browser-storage";
import { useApiQuery } from "@/lib/use-api-query";
import { getProduct, getRelatedProducts, recordProductView } from "../api";
import { defaultVariant, findVariant, lowestPrice, productImage } from "../product-display";
import type { Product } from "../types";

type Selection = { productId: string; color: string; options: Record<string, string>; image: number; quantity: number };

function initialSelection(product: Product): Selection {
  const variant = defaultVariant(product);
  return {
    productId: product._id,
    color: variant?.color?.name ?? "",
    options: { ...(variant?.options ?? {}) },
    image: 0,
    quantity: 1,
  };
}

/** Chi tiết sản phẩm (UC11): tải dữ liệu, ghi lượt xem, chọn màu/tuỳ chọn/số lượng. */
export function useProductDetail(productId: string) {
  const detail = useApiQuery(`product:${productId}`, () => getProduct(productId));
  const related = useApiQuery(`related:${productId}`, () => getRelatedProducts(productId));
  const [stored, setSelection] = useState<Selection | null>(null);
  const product = detail.data?._id === productId || detail.data?.slug === productId ? detail.data : undefined;

  useEffect(() => {
    if (!product) return;
    void recordProductView(product._id).catch(() => undefined);
    rememberProduct({ id: product._id, name: product.name, image: productImage(product), price: lowestPrice(product) });
  }, [product]);

  const selection = product && stored?.productId === product._id ? stored : product ? initialSelection(product) : null;
  const variant = product && selection ? findVariant(product, selection.color, selection.options) : undefined;
  const images = variant?.color?.images ?? [];
  const stock = variant?.stock ?? 0;

  const update = (patch: Partial<Selection>) => {
    if (selection) setSelection({ ...selection, ...patch });
  };

  return {
    product,
    error: detail.error,
    related: related.data ?? [],
    variant,
    images,
    imageIndex: Math.min(selection?.image ?? 0, Math.max(0, images.length - 1)),
    color: selection?.color ?? "",
    options: selection?.options ?? {},
    quantity: Math.min(selection?.quantity ?? 1, Math.max(1, stock)),
    stock,
    selectColor: (color: string) => update({ color, image: 0, quantity: 1 }),
    selectOption: (key: string, value: string) =>
      update({ options: { ...(selection?.options ?? {}), [key]: value }, quantity: 1 }),
    selectImage: (image: number) => update({ image }),
    setQuantity: (quantity: number) => update({ quantity: Math.max(1, Math.min(stock || 1, quantity)) }),
  };
}
