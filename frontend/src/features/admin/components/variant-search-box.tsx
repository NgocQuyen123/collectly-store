"use client";

import type { ReactNode } from "react";
import { Img } from "@/components/ui/img";
import { money } from "@/lib/format";
import { useVariantSearch, variantLabel, type VariantOption } from "../hooks/useVariantSearch";
import { adminFieldClassName } from "./form-styles";

/**
 * Ô tìm phiên bản sản phẩm (tên / SKU) + danh sách kết quả để bấm thêm.
 * `selected` = các SKU đã có trong danh sách (hiện "Đã thêm"); `meta` = thông tin phụ mỗi dòng (giá vốn…).
 */
export function VariantSearchBox<T extends VariantOption>({
  name,
  search,
  onPick,
  selected,
  meta,
  disabled,
  placeholder = "Gõ tên sản phẩm hoặc SKU (từ 2 ký tự)",
}: {
  name: string;
  search: (term: string) => Promise<T[]>;
  onPick: (row: T) => void;
  selected: Set<string>;
  meta?: (row: T) => ReactNode;
  disabled?: (row: T) => string | undefined;
  placeholder?: string;
}) {
  const box = useVariantSearch(name, search);
  return (
    <div className="space-y-2">
      <input
        className={adminFieldClassName}
        placeholder={placeholder}
        value={box.text}
        onChange={(event) => box.setText(event.target.value)}
      />
      {box.tooShort && <p className="text-[12px] text-[#646970]">Nhập ít nhất 2 ký tự.</p>}
      {box.error && <p className="text-[12px] text-[#d63638]">{box.error}</p>}
      {box.loading && <p className="text-[12px] text-[#646970]">Đang tìm…</p>}
      {!box.loading && box.text.trim().length >= 2 && box.results.length === 0 && !box.error && (
        <p className="text-[12px] text-[#646970]">Không tìm thấy phiên bản phù hợp.</p>
      )}
      {box.results.length > 0 && (
        <ul className="max-h-72 divide-y divide-[#f0f0f1] overflow-y-auto border border-[#dcdcde] bg-white">
          {box.results.map((row) => {
            const added = selected.has(row.sku);
            const blocked = disabled?.(row);
            return (
              <li key={row.sku}>
                <button
                  type="button"
                  disabled={added || !!blocked}
                  onClick={() => onPick(row)}
                  className="flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left text-[13px] hover:bg-[#f6f7f7] disabled:cursor-default disabled:opacity-60"
                >
                  {row.image ? (
                    <Img src={row.image} alt="" className="size-9 shrink-0 object-contain" />
                  ) : (
                    <span className="size-9 shrink-0 bg-[#f0f0f1]" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-[#1d2327]">{row.name}</span>
                    <span className="block text-[12px] text-[#646970]">
                      <span className="font-mono">{row.sku}</span>
                      {variantLabel(row) && ` · ${variantLabel(row)}`} · tồn {row.stock}
                    </span>
                  </span>
                  <span className="shrink-0 text-right text-[12px]">
                    <span className="block font-medium text-[#1d2327]">{money.format(row.price)}</span>
                    {meta?.(row)}
                    {added && <span className="block text-[#008a20]">Đã thêm</span>}
                    {!added && blocked && <span className="block text-[#d63638]">{blocked}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
