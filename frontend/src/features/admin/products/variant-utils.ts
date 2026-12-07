import { createLocalId } from "./product-form-model";
import { findStandardOption, STANDARD_OPTIONS } from "./standard-options";
import type { ImageItem, VariantFormItem, VariantOption } from "./types";

/** Các phép biến đổi bất biến trên biến thể; component chỉ gọi hàm và đẩy kết quả lên qua onChange. */

export function duplicateVariant(variant: VariantFormItem): VariantFormItem {
  return {
    ...variant,
    id: createLocalId(),
    sku: variant.sku ? `${variant.sku}-COPY` : "",
    options: variant.options.map((option) => ({ ...option })),
    color: {
      ...variant.color,
      images: variant.color.images.map((image) => ({ ...image, id: createLocalId() })),
    },
    isExpanded: true,
  };
}

/** Thêm thông số mới, ưu tiên key chuẩn chưa được dùng. */
export function appendOption(options: VariantOption[]): VariantOption[] {
  const usedKeys = new Set(options.map((option) => option.key));
  const firstAvailable = STANDARD_OPTIONS.find((option) => !usedKeys.has(option.key));
  return [...options, { key: firstAvailable?.key ?? "", value: firstAvailable?.presets[0] ?? "" }];
}

/** Đổi key thì đặt lại value về gợi ý đầu tiên của key mới. */
export function changeOptionKey(options: VariantOption[], index: number, key: string): VariantOption[] {
  const value = findStandardOption(key)?.presets[0] || "";
  return options.map((option, i) => (i === index ? { key, value } : option));
}

export function changeOptionValue(options: VariantOption[], index: number, value: string): VariantOption[] {
  return options.map((option, i) => (i === index ? { ...option, value } : option));
}

export const removeAt = <T>(items: T[], index: number) => items.filter((_, i) => i !== index);

/** Tạo ảnh tạm (URL blob) từ file người dùng chọn. */
export function createLocalImages(files: FileList, defaultAlt: string): ImageItem[] {
  return Array.from(files).map((file) => ({
    id: createLocalId(),
    url: URL.createObjectURL(file),
    alt: defaultAlt,
    file,
  }));
}

/** Chuẩn hoá ô nhập mã màu: tự thêm "#" ở đầu. */
export function normalizeHexInput(value: string) {
  const trimmed = value.trim();
  return trimmed && !trimmed.startsWith("#") ? `#${trimmed}` : trimmed;
}
