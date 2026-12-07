import type { Category } from "@/features/categories/types";
import { MetaBox } from "../../components/meta-box";
import { formatPriceRange } from "../product-form-model";
import type { ProductFormState } from "../types";

/** Xem trước thẻ sản phẩm như ngoài cửa hàng: ảnh bìa, danh mục, chấm màu, khoảng giá. */
export function ProductPreviewCard({ form, categories }: { form: ProductFormState; categories: Category[] }) {
  const coverImage = form.variants[0]?.color.images[0]?.url;
  const category = categories.find((item) => item._id === form.categoryId);
  const prices = form.variants.map((variant) => variant.price).filter((price) => price > 0);
  const priceLabel = prices.length ? formatPriceRange(Math.min(...prices), Math.max(...prices)) : "0 ₫";

  return (
    <MetaBox title="Xem trước thẻ sản phẩm">
      <div className="overflow-hidden rounded-[2px] border border-[#eeede7] bg-white shadow-xs">
        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-[#e9ebdf]">
          {coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={coverImage} alt="Preview" className="size-full object-cover" />
          ) : (
            <span className="text-xs text-[#70766a]">Chưa có ảnh bìa</span>
          )}
        </div>
        <div className="space-y-1.5 p-3">
          <div className="text-[10px] font-bold uppercase text-[#858980]">
            {category ? category.name : "Chưa chọn danh mục"}
          </div>
          <div className="truncate text-[14px] font-semibold text-[#20241f]">{form.name || "Tên sản phẩm"}</div>
          <div className="flex items-center gap-1.5 py-1">
            {form.variants.map((variant) => (
              <span
                key={variant.id}
                className="inline-block size-3.5 rounded-full border border-black/10 shadow-xs"
                style={{ backgroundColor: variant.color.hex || "#e3e4e5" }}
                title={variant.color.name || "Màu sắc"}
              />
            ))}
          </div>
          <div className="text-[13px] font-bold text-[#1d2327]">{priceLabel}</div>
        </div>
      </div>
    </MetaBox>
  );
}
