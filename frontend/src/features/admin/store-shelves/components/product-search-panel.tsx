"use client";

import type { Product } from "@/features/products/types";
import { adminFieldClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { useShelfProductSearch } from "../hooks/useShelfProductSearch";
import { fromProduct } from "../store-shelf-model";
import { ShelfRow } from "./shelf-row";

type Props = { chosenIds: Set<string>; full: boolean; onAdd: (product: Product) => void };

/** Tìm sản phẩm và thêm vào cuối kệ. */
export function ProductSearchPanel({ chosenIds, full, onAdd }: Props) {
  const search = useShelfProductSearch();

  return (
    <section className="min-w-0">
      <h3 className="mb-2 font-semibold text-[#1d2327]">Tìm sản phẩm</h3>
      <form
        className="mb-2 flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          search.search();
        }}
      >
        <input
          className={adminFieldClassName}
          value={search.keyword}
          placeholder="Tên sản phẩm"
          onChange={(event) => search.setKeyword(event.target.value)}
        />
        <button type="submit" className={adminSecondaryButtonClassName}>
          Tìm
        </button>
      </form>
      {search.error && <p className="text-[#b32d2e]">{search.error}</p>}
      <ul className="max-h-80 overflow-y-auto border border-[#dcdcde]">
        {search.loading && <li className="p-3 text-[#646970]">Đang tải…</li>}
        {!search.loading && !search.results.length && (
          <li className="p-3 text-[#646970]">Không có sản phẩm phù hợp.</li>
        )}
        {search.results.map((product) => {
          const item = fromProduct(product);
          return (
            <ShelfRow
              key={product._id}
              image={item.image}
              missingImage="Chưa có ảnh bìa"
              title={item.name}
              detail={item.price}
              warning={item.isActive ? undefined : "Đang ẩn"}
            >
              <button
                type="button"
                className="text-[12px] text-[#2271b1] hover:underline disabled:cursor-not-allowed disabled:text-[#a7aaad] disabled:no-underline"
                disabled={chosenIds.has(product._id) || full}
                onClick={() => onAdd(product)}
              >
                {chosenIds.has(product._id) ? "Đã thêm" : "Thêm"}
              </button>
            </ShelfRow>
          );
        })}
      </ul>
    </section>
  );
}
