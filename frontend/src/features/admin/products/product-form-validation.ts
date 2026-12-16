import type { Category } from "@/features/categories/types";
import { isHexColor } from "./product-form-model";
import type { ProductFormState } from "./types";

/** Kiểm tra form sản phẩm phía client; trả message lỗi tiếng Việt hoặc null nếu hợp lệ. */
export function validateProductForm(form: ProductFormState, categories: Category[]): string | null {
  if (!form.name.trim()) return "Vui lòng nhập tên sản phẩm.";
  if (!form.slug.trim()) return "Vui lòng nhập đường dẫn tĩnh (slug).";
  if (!form.categoryId) return "Vui lòng chọn một danh mục sản phẩm hợp lệ.";

  const category = categories.find((item) => item._id === form.categoryId);
  if (!category || !category.parentId) {
    return "Sản phẩm chỉ được thuộc danh mục con, không được chọn danh mục cha.";
  }

  if (!Number.isInteger(Number(form.weight)) || form.weight < 1) {
    return "Vui lòng nhập khối lượng sản phẩm (gram, số nguyên > 0) để tính phí vận chuyển.";
  }
  const halfSpec = form.specs.find((spec) => !spec.name.trim() !== !spec.value.trim());
  if (halfSpec) return "Mỗi dòng thông số kỹ thuật cần có cả tên và giá trị.";

  if (!form.variants || form.variants.length === 0) {
    return "Sản phẩm cần có ít nhất một phiên bản.";
  }

  const skus = new Set<string>();
  for (const [index, variant] of form.variants.entries()) {
    const sku = variant.sku.trim();
    if (!sku) return `Biến thể #${index + 1} chưa có mã SKU.`;
    if (skus.has(sku)) return `Mã SKU "${sku}" bị trùng lặp giữa các biến thể.`;
    skus.add(sku);

    if (variant.price < 0 || isNaN(variant.price)) return `Giá của biến thể "${sku}" không hợp lệ.`;
    if (variant.compareAtPrice > 0 && variant.compareAtPrice <= variant.price) {
      return `Giá gốc của biến thể "${sku}" phải lớn hơn giá bán.`;
    }
    if (variant.stock < 0 || isNaN(variant.stock)) return `Tồn kho của biến thể "${sku}" không hợp lệ.`;

    if (!variant.color.name.trim()) return `Vui lòng nhập tên màu cho biến thể "${sku}".`;
    if (!isHexColor(variant.color.hex)) {
      return `Mã màu "${variant.color.hex}" của biến thể "${sku}" không đúng định dạng #RRGGBB (VD: #e3e4e5).`;
    }

    if (!variant.color.images || variant.color.images.length === 0) {
      return `Biến thể "${sku}" cần ít nhất một hình ảnh.`;
    }
  }

  return null;
}
