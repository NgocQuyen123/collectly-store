"use client";

import { createEmptyVariant, revokeLocalImages } from "../product-form-model";
import type { VariantFormItem } from "../types";
import { duplicateVariant } from "../variant-utils";
import { VariantItem } from "./variant-item";

interface VariantAccordionProps {
  variants: VariantFormItem[];
  productName: string;
  onUpdateVariants: (variants: VariantFormItem[]) => void;
}

/** Danh sách biến thể dạng accordion: chỉ lo thêm / nhân bản / xóa / cập nhật từng phần tử. */
export function VariantAccordion({ variants, productName, onUpdateVariants }: VariantAccordionProps) {
  const replaceAt = (index: number, next: VariantFormItem) =>
    onUpdateVariants(variants.map((variant, i) => (i === index ? next : variant)));

  function duplicateAt(index: number) {
    const next = [...variants];
    next.splice(index + 1, 0, duplicateVariant(variants[index]));
    onUpdateVariants(next);
  }

  function removeAt(index: number) {
    if (variants.length <= 1) {
      alert("Sản phẩm cần có ít nhất 1 biến thể.");
      return;
    }
    revokeLocalImages(variants[index].color.images);
    onUpdateVariants(variants.filter((_, i) => i !== index));
  }

  return (
    <div className="border border-[#c3c4c7] bg-white">
      <div className="flex flex-wrap items-center justify-between border-b border-[#dcdcde] px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-[#1d2327]">Dữ liệu sản phẩm — Các biến thể</span>
          <span className="rounded-full bg-[#f0f0f1] px-2 py-0.5 text-[11px] font-medium text-[#50575e]">
            {variants.length} phiên bản
          </span>
        </div>
        <button
          type="button"
          onClick={() => onUpdateVariants([...variants, createEmptyVariant()])}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-[3px] border border-[#2271b1] bg-white px-3 py-1 text-[12.5px] font-medium text-[#2271b1] hover:bg-[#f0f6fc]"
        >
          <span>+</span>
          <span>Thêm biến thể</span>
        </button>
      </div>

      <div className="space-y-3 p-4">
        {variants.map((variant, index) => (
          <VariantItem
            key={variant.id}
            index={index}
            variant={variant}
            productName={productName}
            onChange={(next) => replaceAt(index, next)}
            onDuplicate={() => duplicateAt(index)}
            onRemove={() => removeAt(index)}
          />
        ))}
      </div>
    </div>
  );
}
