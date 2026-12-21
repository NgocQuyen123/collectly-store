import type { VariantColor, VariantFormItem } from "../types";
import { VariantColorFields } from "./variant-color-fields";
import { VariantImageGallery } from "./variant-image-gallery";
import { VariantItemHeader } from "./variant-item-header";
import { VariantOptionsEditor } from "./variant-options-editor";
import { VariantPricingFields } from "./variant-pricing-fields";

type VariantItemProps = {
  index: number;
  variant: VariantFormItem;
  productName: string;
  onChange: (variant: VariantFormItem) => void;
  onDuplicate: () => void;
  /** Không truyền = không xoá được (sản phẩm cần ít nhất 1 biến thể). */
  onRemove?: () => void;
};

/** Một biến thể: header thu gọn + thân gồm giá/kho, màu, thông số, ảnh. */
export function VariantItem({ index, variant, productName, onChange, onDuplicate, onRemove }: VariantItemProps) {
  const isExpanded = variant.isExpanded ?? true;
  const patch = (changes: Partial<VariantFormItem>) => onChange({ ...variant, ...changes });
  const patchColor = (changes: Partial<VariantColor>) => patch({ color: { ...variant.color, ...changes } });
  const defaultImageAlt = `${productName.trim() || "Sản phẩm"} - ${variant.color.name.trim() || "Màu sắc"}`;

  return (
    <div className="rounded-[2px] border border-[#dcdcde] bg-white shadow-xs transition-all">
      <VariantItemHeader
        index={index}
        variant={variant}
        isExpanded={isExpanded}
        onToggle={() => patch({ isExpanded: !isExpanded })}
        onDuplicate={onDuplicate}
        onRemove={onRemove}
      />

      {isExpanded && (
        <div className="space-y-4 border-t border-[#dcdcde] bg-white p-4 text-[13px]">
          <VariantPricingFields
            sku={variant.sku}
            price={variant.price}
            compareAtPrice={variant.compareAtPrice}
            stock={variant.stock}
            onChange={patch}
          />

          <div className="grid gap-4 border-t border-[#f0f0f1] pt-2 lg:grid-cols-2">
            <VariantColorFields name={variant.color.name} hex={variant.color.hex} onChange={patchColor} />
            <VariantOptionsEditor
              variantId={variant.id}
              options={variant.options}
              onChange={(options) => patch({ options })}
            />
          </div>

          <VariantImageGallery
            images={variant.color.images}
            defaultAlt={defaultImageAlt}
            onChange={(images) => patchColor({ images })}
          />
        </div>
      )}
    </div>
  );
}
