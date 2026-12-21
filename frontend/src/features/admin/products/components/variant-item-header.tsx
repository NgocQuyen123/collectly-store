import { money } from "@/lib/format";
import type { VariantFormItem } from "../types";

type VariantItemHeaderProps = {
  index: number;
  variant: VariantFormItem;
  isExpanded: boolean;
  onToggle: () => void;
  onDuplicate: () => void;
  onRemove?: () => void;
};

/** Dòng tóm tắt biến thể (ảnh/màu, SKU, giá, kho) + thao tác Nhân bản / Xóa / thu gọn. */
export function VariantItemHeader({
  index,
  variant,
  isExpanded,
  onToggle,
  onDuplicate,
  onRemove,
}: VariantItemHeaderProps) {
  const firstImage = variant.color.images[0]?.url;

  return (
    <div
      className="flex cursor-pointer select-none items-center justify-between gap-3 bg-[#f6f7f7] px-4 py-2.5 text-[13px] hover:bg-[#f0f0f1]"
      onClick={onToggle}
    >
      <div className="flex min-w-0 items-center gap-3">
        <span className="font-mono text-xs text-[#8c8f94]">#{index + 1}</span>
        <div className="relative size-6 shrink-0 overflow-hidden rounded-full border border-[#c3c4c7]">
          {firstImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={firstImage} alt="Preview" className="size-full object-cover" />
          ) : (
            <div className="size-full" style={{ backgroundColor: variant.color.hex || "#e3e4e5" }} />
          )}
        </div>
        <div className="flex min-w-0 items-center gap-2 truncate">
          <span className="truncate font-semibold text-[#1d2327]">{variant.color.name || "Chưa đặt màu"}</span>
          <span className="text-[#8c8f94]">•</span>
          <span className="truncate font-mono text-xs text-[#50575e]">{variant.sku || "Mã SKU trống"}</span>
          <span className="text-[#8c8f94]">•</span>
          <span className="font-medium text-[#2271b1]">{money.format(variant.price || 0)}</span>
          <span className="text-xs text-[#8c8f94]">(Kho: {variant.stock || 0})</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          onClick={onDuplicate}
          className="cursor-pointer text-[12px] text-[#2271b1] hover:underline"
          title="Nhân bản biến thể này"
        >
          Nhân bản
        </button>
        <span className="text-[#dcdcde]">|</span>
        <button
          type="button"
          onClick={onRemove}
          disabled={!onRemove}
          className="cursor-pointer text-[12px] text-[#b32d2e] hover:underline disabled:cursor-not-allowed disabled:text-[#a7aaad] disabled:no-underline"
          title={onRemove ? "Xóa biến thể này" : "Sản phẩm cần có ít nhất 1 biến thể"}
        >
          Xóa
        </button>
        <button
          type="button"
          onClick={onToggle}
          aria-label={isExpanded ? "Thu gọn biến thể" : "Mở rộng biến thể"}
          className="cursor-pointer p-1 text-[#646970] hover:text-[#1d2327]"
        >
          <svg
            className={`size-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      </div>
    </div>
  );
}
