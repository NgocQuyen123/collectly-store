import { money } from "@/lib/format";
import { optionKeys, optionLabel, optionPrompt, optionValues, productColors } from "../product-display";
import type { Product } from "../types";

type VariantPickerProps = {
  product: Product;
  color: string;
  options: Record<string, string>;
  onColor: (color: string) => void;
  onOption: (key: string, value: string) => void;
};

/**
 * Chọn màu (chấm tròn) rồi các tuỳ chọn khác (mỗi lựa chọn một ô ngang: tên bên trái, giá bên phải),
 * tiêu đề kiểu Apple: "Màu sắc. Chọn màu bạn thích."
 */
export function VariantPicker({ product, color, options, onColor, onOption }: VariantPickerProps) {
  const colors = productColors(product);
  const sameColor = product.variants.filter((variant) => variant.color?.name === color);

  return (
    <div className="pdp-options">
      {colors.length > 0 && (
        <section className="pdp-option">
          <h2 className="pdp-option-title">
            Màu sắc. <span>Chọn màu bạn thích.</span>
          </h2>
          <div className="pdp-swatches" role="radiogroup" aria-label="Màu sắc">
            {colors.map((item) => (
              <button
                key={item.name}
                type="button"
                role="radio"
                aria-checked={item.name === color}
                aria-label={item.name}
                title={item.name}
                className={`pdp-swatch${item.name === color ? " active" : ""}`}
                style={{ background: item.hex }}
                onClick={() => onColor(item.name)}
              />
            ))}
          </div>
          {color && <p className="pdp-swatch-name">Màu – {color}</p>}
        </section>
      )}

      {optionKeys(product).map((key) => {
        const values = optionValues(sameColor, key);
        if (!values.length) return null;
        return (
          <section key={key} className="pdp-option">
            <h2 className="pdp-option-title">
              {optionLabel(key)}. <span>{optionPrompt(key)}</span>
            </h2>
            <div className="pdp-option-list" role="radiogroup" aria-label={optionLabel(key)}>
              {values.map((value) => {
                const match = sameColor.find((variant) => variant.options?.[key] === value);
                const soldOut = !sameColor.some((variant) => variant.options?.[key] === value && variant.stock > 0);
                const active = options[key] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`pdp-option-tile${active ? " active" : ""}${soldOut ? " sold-out" : ""}`}
                    onClick={() => onOption(key, value)}
                  >
                    <strong>{value}</strong>
                    <span>{soldOut ? "Hết hàng" : match ? money.format(match.price) : ""}</span>
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
