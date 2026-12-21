import type { CreateProductPayload } from "./api";
import type { Product } from "@/features/products/types";
import { money } from "@/lib/format";
import type { ImageItem, ProductFormState, VariantFormItem } from "./types";

/** ID tạm cho phần tử form (biến thể, ảnh) trước khi lưu; không gửi lên backend. */
export function createLocalId(): string {
  return Math.random().toString(36).slice(2);
}

export function slugify(text: string): string {
  return text
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export const isHexColor = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value);

export function formatPriceRange(minPrice: number, maxPrice: number) {
  return minPrice === maxPrice ? money.format(minPrice) : `${money.format(minPrice)} – ${money.format(maxPrice)}`;
}

/** Giá sau khi đổi theo % (giống backend): làm tròn tới 1.000đ, không âm. */
export const adjustPriceByPercent = (price: number, percent: number) =>
  Math.max(0, Math.round((price * (100 + percent)) / 100 / 1000) * 1000);

/** % hợp lệ cho "Đổi giá hàng loạt": số nguyên khác 0, từ -90 đến 500. */
export function parseBulkPercent(text: string) {
  const value = Number(text.trim());
  return text.trim() && Number.isInteger(value) && value !== 0 && value >= -90 && value <= 500 ? value : null;
}

export function createEmptyVariant(): VariantFormItem {
  return {
    id: createLocalId(),
    sku: "",
    price: 0,
    compareAtPrice: 0,
    stock: 0,
    options: [],
    color: { name: "", hex: "#000000", images: [] },
    isExpanded: true,
  };
}

export function createEmptyProductForm(): ProductFormState {
  return {
    name: "",
    slug: "",
    categoryId: "",
    brandId: "",
    description: "",
    coverImage: null,
    isActive: true,
    isFeatured: false,
    weight: 0,
    length: 0,
    width: 0,
    height: 0,
    specs: [],
    variants: [createEmptyVariant()],
  };
}

/** Thu hồi URL blob của các ảnh chưa upload để tránh rò rỉ bộ nhớ. */
export function revokeLocalImages(images: ImageItem[]) {
  images.forEach((image) => {
    if (image.file) URL.revokeObjectURL(image.url);
  });
}

/** Chuyển sản phẩm từ backend sang trạng thái form chỉnh sửa. */
export function productToFormState(product: Product): ProductFormState {
  return {
    name: product.name,
    slug: product.slug,
    categoryId:
      typeof product.categoryId === "object" && product.categoryId !== null
        ? product.categoryId._id
        : String(product.categoryId),
    brandId:
      typeof product.brandId === "object" && product.brandId !== null ? product.brandId._id : (product.brandId ?? ""),
    description: product.description || "",
    coverImage: product.coverImage ? { id: createLocalId(), url: product.coverImage } : null,
    isActive: product.isActive ?? true,
    isFeatured: product.isFeatured ?? false,
    weight: product.weight ?? 0,
    length: product.length ?? 0,
    width: product.width ?? 0,
    height: product.height ?? 0,
    specs: (product.specs ?? []).map((spec) => ({ id: createLocalId(), name: spec.name, value: spec.value })),
    variants: product.variants.map((variant, index) => ({
      id: createLocalId(),
      sku: variant.sku,
      price: variant.price,
      compareAtPrice: variant.compareAtPrice ?? 0,
      stock: variant.stock,
      options:
        variant.options && typeof variant.options === "object"
          ? Object.entries(variant.options).map(([key, value]) => ({ key, value: String(value) }))
          : [],
      color: {
        name: variant.color?.name || "",
        hex: variant.color?.hex || "#000000",
        images: (variant.color?.images || []).map((image) => ({ id: createLocalId(), url: image.url, alt: image.alt })),
      },
      isExpanded: index === 0,
    })),
  };
}

const optionalSize = (value: number) => (value > 0 ? Math.round(Number(value)) : undefined);

/** Chuyển form (đã upload hết ảnh) thành payload gửi backend. */
export function toProductPayload(form: ProductFormState): CreateProductPayload {
  return {
    name: form.name.trim(),
    slug: form.slug.trim().toLowerCase(),
    categoryId: form.categoryId,
    brandId: form.brandId || null,
    description: form.description.trim(),
    coverImage: form.coverImage?.url ?? "",
    isActive: form.isActive,
    isFeatured: form.isFeatured,
    weight: Math.round(Number(form.weight)),
    length: optionalSize(form.length),
    width: optionalSize(form.width),
    height: optionalSize(form.height),
    specs: form.specs
      .map((spec) => ({ name: spec.name.trim(), value: spec.value.trim() }))
      .filter((spec) => spec.name && spec.value),
    variants: form.variants.map((variant) => {
      const options: Record<string, string> = {};
      variant.options.forEach((option) => {
        const key = option.key.trim();
        if (key) options[key] = option.value.trim();
      });

      return {
        sku: variant.sku.trim(),
        price: Number(variant.price),
        compareAtPrice: variant.compareAtPrice > 0 ? Number(variant.compareAtPrice) : undefined,
        stock: Number(variant.stock),
        options: Object.keys(options).length > 0 ? options : undefined,
        color: {
          name: variant.color.name.trim(),
          hex: variant.color.hex.trim(),
          images: variant.color.images.map((image) => ({ url: image.url, alt: image.alt?.trim() || undefined })),
        },
      };
    }),
  };
}
