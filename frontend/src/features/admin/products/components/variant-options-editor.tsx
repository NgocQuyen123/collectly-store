import { findStandardOption, STANDARD_OPTIONS } from "../standard-options";
import type { VariantOption } from "../types";
import { appendOption, changeOptionKey, changeOptionValue, removeAt } from "../variant-utils";
import { variantSectionTitleClassName } from "./variant-styles";

type VariantOptionsEditorProps = {
  variantId: string;
  options: VariantOption[];
  onChange: (options: VariantOption[]) => void;
};

/** Danh sách thông số cấu hình chuẩn hoá (RAM, dung lượng…) của một biến thể. */
export function VariantOptionsEditor({ variantId, options, onChange }: VariantOptionsEditorProps) {
  const usedKeys = new Set(options.map((option) => option.key));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className={variantSectionTitleClassName}>Thông số cấu hình (chuẩn hóa)</span>
        <button
          type="button"
          onClick={() => onChange(appendOption(options))}
          disabled={options.length >= STANDARD_OPTIONS.length}
          className="cursor-pointer text-[11.5px] text-[#2271b1] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
        >
          + Thêm thông số
        </button>
      </div>

      {options.length === 0 ? (
        <p className="text-[12px] italic text-[#8c8f94]">
          Chưa có thông số (VD: RAM: 16GB, Dung lượng: 512GB). Bấm &quot;+ Thêm thông số&quot; để chọn.
        </p>
      ) : (
        <div className="max-h-48 space-y-2 overflow-y-auto pr-1">
          {options.map((option, index) => (
            <OptionRow
              key={index}
              option={option}
              datalistId={`datalist-${variantId}-${index}-${option.key}`}
              usedKeys={usedKeys}
              onKeyChange={(key) => onChange(changeOptionKey(options, index, key))}
              onValueChange={(value) => onChange(changeOptionValue(options, index, value))}
              onRemove={() => onChange(removeAt(options, index))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

type OptionRowProps = {
  option: VariantOption;
  datalistId: string;
  usedKeys: Set<string>;
  onKeyChange: (key: string) => void;
  onValueChange: (value: string) => void;
  onRemove: () => void;
};

function OptionRow({ option, datalistId, usedKeys, onKeyChange, onValueChange, onRemove }: OptionRowProps) {
  const definition = findStandardOption(option.key);

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={option.key}
        onChange={(event) => onKeyChange(event.target.value)}
        className="h-8 w-5/12 cursor-pointer rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[12px] text-[#2c3338] outline-none focus:border-[#2271b1]"
      >
        {STANDARD_OPTIONS.map((item) => {
          // Mỗi key chỉ được dùng một lần trong cùng biến thể.
          const isAlreadyUsed = usedKeys.has(item.key) && option.key !== item.key;
          return (
            <option key={item.key} value={item.key} disabled={isAlreadyUsed}>
              {item.label} {isAlreadyUsed ? "(đã chọn)" : ""}
            </option>
          );
        })}
        {/* Key cũ không còn trong danh sách chuẩn */}
        {option.key && !definition && <option value={option.key}>{option.key}</option>}
      </select>

      <div className="relative flex w-7/12 items-center">
        <input
          type="text"
          list={datalistId}
          value={option.value}
          onChange={(event) => onValueChange(event.target.value)}
          placeholder={definition?.presets[0] ? `Gợi ý: ${definition.presets[0]}` : "Nhập giá trị..."}
          className="h-8 w-full rounded-[2px] border border-[#8c8f94] px-2 text-[12px] text-[#1d2327] outline-none focus:border-[#2271b1]"
        />
        {definition?.presets && (
          <datalist id={datalistId}>
            {definition.presets.map((preset) => (
              <option key={preset} value={preset} />
            ))}
          </datalist>
        )}
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-[2px] font-bold text-[#b32d2e] hover:bg-[#fbefec]"
        title="Xóa thông số này"
      >
        ×
      </button>
    </div>
  );
}
