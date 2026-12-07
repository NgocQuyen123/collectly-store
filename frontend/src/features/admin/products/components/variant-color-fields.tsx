import { isHexColor } from "../product-form-model";
import type { VariantColor } from "../types";
import { normalizeHexInput } from "../variant-utils";
import { requiredMark, variantSectionTitleClassName } from "./variant-styles";

type VariantColorFieldsProps = {
  name: string;
  hex: string;
  onChange: (patch: Partial<VariantColor>) => void;
};

const labelClassName = "mb-1 block text-[11px] text-[#50575e]";
const inputClassName =
  "h-8.5 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1]";

/** Tên màu + mã màu Hex (color picker và ô nhập tay). */
export function VariantColorFields({ name, hex, onChange }: VariantColorFieldsProps) {
  return (
    <div className="space-y-3">
      <div className={variantSectionTitleClassName}>Màu sắc phiên bản {requiredMark}</div>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className={labelClassName}>Tên màu hiển thị</label>
          <input
            type="text"
            value={name}
            onChange={(event) => onChange({ name: event.target.value })}
            placeholder="VD: Titan Sa Mạc"
            required
            className={inputClassName}
          />
        </div>
        <div>
          <label className={labelClassName}>Mã màu Hex</label>
          <div className="flex items-center gap-1.5">
            <input
              type="color"
              value={isHexColor(hex) ? hex : "#000000"}
              onChange={(event) => onChange({ hex: event.target.value })}
              className="size-8.5 cursor-pointer rounded-[2px] border border-[#8c8f94] bg-white p-0.5"
            />
            <input
              type="text"
              maxLength={7}
              value={hex}
              onChange={(event) => onChange({ hex: normalizeHexInput(event.target.value) })}
              placeholder="#e3e4e5"
              required
              className={`${inputClassName} font-mono uppercase`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
