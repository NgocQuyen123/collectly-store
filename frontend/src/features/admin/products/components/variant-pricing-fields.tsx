import type { VariantFormItem } from "../types";
import { requiredMark, variantInputClassName } from "./variant-styles";

type PricingPatch = Partial<Pick<VariantFormItem, "sku" | "price" | "stock">>;

type VariantPricingFieldsProps = {
  sku: string;
  price: number;
  stock: number;
  onChange: (patch: PricingPatch) => void;
};

const labelClassName = "mb-1 block text-[12px] font-medium text-[#1d2327]";
const toNonNegative = (value: string) => Math.max(0, Number(value));

/** Hàng SKU / Giá bán / Tồn kho. */
export function VariantPricingFields({ sku, price, stock, onChange }: VariantPricingFieldsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div>
        <label className={labelClassName}>Mã SKU {requiredMark}</label>
        <input
          type="text"
          value={sku}
          onChange={(event) => onChange({ sku: event.target.value.trim().toUpperCase() })}
          placeholder="VD: IPHONE17-256-DES"
          required
          className={variantInputClassName}
        />
      </div>
      <div>
        <label className={labelClassName}>Giá bán (VNĐ) {requiredMark}</label>
        <input
          type="number"
          min="0"
          step="1000"
          value={price || ""}
          onChange={(event) => onChange({ price: toNonNegative(event.target.value) })}
          placeholder="32990000"
          required
          className={variantInputClassName}
        />
      </div>
      <div>
        <label className={labelClassName}>Số lượng tồn kho {requiredMark}</label>
        <input
          type="number"
          min="0"
          value={stock ?? 0}
          onChange={(event) => onChange({ stock: toNonNegative(event.target.value) })}
          placeholder="20"
          required
          className={variantInputClassName}
        />
      </div>
    </div>
  );
}
