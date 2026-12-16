"use client";

import type { Category } from "@/features/categories/types";
import type { Brand } from "@/features/products/types";
import type { CreateProductPayload } from "../api";
import { useProductForm } from "../hooks/useProductForm";
import type { ProductFormState } from "../types";
import { BrandBox } from "./brand-box";
import { CategoryTree } from "./category-tree";
import { CoverImageBox } from "./cover-image-box";
import { ProductBasicInfo } from "./product-basic-info";
import { ProductPreviewCard } from "./product-preview-card";
import { ProductShippingBox } from "./product-shipping-box";
import { ProductSpecsEditor } from "./product-specs-editor";
import { PublishBox } from "./publish-box";
import { VariantAccordion } from "./variant-accordion";

interface ProductFormProps {
  initialData?: ProductFormState;
  editingId?: string;
  categories: Category[];
  brands: Brand[];
  createdAt?: string;
  updatedAt?: string;
  onCancel: () => void;
  onSaveSuccess: (notice: string) => void;
  saveAction: (payload: CreateProductPayload) => Promise<unknown>;
}

/** Form tạo/sửa sản phẩm: layout 2 cột, state nằm trong `useProductForm`. */
export function ProductForm({
  initialData,
  editingId,
  categories,
  brands,
  createdAt,
  updatedAt,
  onCancel,
  onSaveSuccess,
  saveAction,
}: ProductFormProps) {
  const isEditing = Boolean(editingId);
  const { form, update, patch, setName, commitSlug, setCoverImage, busyMessage, errorMessage, submit } = useProductForm(
    {
      initialData,
      isEditing,
      categories,
      saveAction,
      onSaveSuccess,
    },
  );

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c3c4c7] pb-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-[3px] border border-[#8c8f94] bg-white px-2.5 py-1 text-[13px] text-[#2c3338] hover:border-[#2271b1] hover:text-[#2271b1]"
          >
            ← Quay lại danh sách
          </button>
          <h1 className="text-[22px] font-normal text-[#1d2327]">
            {isEditing ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới"}
          </h1>
        </div>
        {isEditing && (
          <span className="rounded bg-[#f0f0f1] px-2 py-1 font-mono text-xs text-[#646970]">ID: {editingId}</span>
        )}
      </div>

      {errorMessage && (
        <div className="border-l-4 border-[#d63638] bg-white p-4 text-[13px] text-[#1d2327] shadow-xs">
          <p className="font-semibold text-[#d63638]">Lỗi khi lưu sản phẩm:</p>
          <p className="mt-0.5">{errorMessage}</p>
        </div>
      )}

      {busyMessage && (
        <div className="flex animate-pulse items-center gap-3 border-l-4 border-[#2271b1] bg-white p-4 text-[13px] text-[#1d2327] shadow-xs">
          <div className="size-4 animate-spin rounded-full border-2 border-[#2271b1] border-t-transparent" />
          <span>{busyMessage}</span>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          <ProductBasicInfo
            name={form.name}
            slug={form.slug}
            description={form.description}
            onNameChange={setName}
            onSlugCommit={commitSlug}
            onDescriptionChange={(description) => update("description", description)}
          />
          <VariantAccordion
            variants={form.variants}
            productName={form.name}
            onUpdateVariants={(variants) => update("variants", variants)}
          />
          <ProductSpecsEditor specs={form.specs} onChange={(specs) => update("specs", specs)} />
        </div>

        <div className="space-y-5 lg:col-span-4">
          <PublishBox
            isActive={form.isActive}
            isFeatured={form.isFeatured}
            isEditing={isEditing}
            busy={Boolean(busyMessage)}
            createdAt={createdAt}
            updatedAt={updatedAt}
            onActiveChange={(isActive) => update("isActive", isActive)}
            onFeaturedChange={(isFeatured) => update("isFeatured", isFeatured)}
            onCancel={onCancel}
            onSubmit={() => void submit()}
          />
          <CoverImageBox image={form.coverImage} productName={form.name} onChange={setCoverImage} />
          <CategoryTree
            categories={categories}
            selectedCategoryId={form.categoryId}
            onSelectCategory={(categoryId) => update("categoryId", categoryId)}
          />
          <BrandBox brands={brands} value={form.brandId} onChange={(brandId) => update("brandId", brandId)} />
          <ProductShippingBox
            value={{ weight: form.weight, length: form.length, width: form.width, height: form.height }}
            onChange={patch}
          />
          <ProductPreviewCard form={form} categories={categories} />
        </div>
      </div>
    </div>
  );
}
