import { money } from "@/lib/format";
import { getVariantLabel, type ProductVariant } from "../types";

type VariantPickerProps = {
  variants: ProductVariant[];
  selectedSku?: string;
  onSelect: (sku: string) => void;
};

/** Danh sách phiên bản (màu · dung lượng) kèm giá và tồn kho. */
export function VariantPicker({ variants, selectedSku, onSelect }: VariantPickerProps) {
  return (
    <div className="variant-list">
      {variants.map((variant) => {
        const isSelected = selectedSku === variant.sku;
        return (
          <button
            type="button"
            key={variant.sku}
            onClick={() => onSelect(variant.sku)}
            className={`variant-row w-full text-left transition-colors ${
              isSelected ? "bg-[#edf0e7] px-3" : "px-1 hover:bg-[#f1f0ea]"
            }`}
          >
            <span>
              <strong>{getVariantLabel(variant)}</strong>
              <small>Mã sản phẩm: {variant.sku}</small>
            </span>
            <span>
              <strong>{money.format(variant.price)}</strong>
              <small>{variant.stock > 0 ? `Còn ${variant.stock} sản phẩm` : "Tạm hết hàng"}</small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
