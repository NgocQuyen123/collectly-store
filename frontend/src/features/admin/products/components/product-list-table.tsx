"use client";

import { useMemo, type ReactNode } from "react";
import type { Category } from "@/features/categories/types";
import type { Product } from "@/features/products/types";
import { ProductListToolbar } from "./product-list-toolbar";
import { ProductRow } from "./product-row";

interface ProductListTableProps {
  products: Product[];
  categories: Category[];
  loading: boolean;
  searchKeyword: string;
  selectedCategoryId: string;
  onSearchChange: (keyword: string) => void;
  onCategoryFilterChange: (categoryId: string) => void;
  onAddNew: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

const COLUMNS = ["Tên sản phẩm", "Danh mục", "Biến thể & Kho", "Giá bán", "Trạng thái"];

/** Màn danh sách sản phẩm: tiêu đề, toolbar lọc, bảng. */
export function ProductListTable({
  products,
  categories,
  loading,
  searchKeyword,
  selectedCategoryId,
  onSearchChange,
  onCategoryFilterChange,
  onAddNew,
  onEdit,
  onDelete,
}: ProductListTableProps) {
  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category._id, category.name])),
    [categories],
  );
  const categoryNameOf = (product: Product) =>
    typeof product.categoryId === "object"
      ? product.categoryId?.name
      : categoryNames.get(product.categoryId) || "Chưa phân loại";

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c3c4c7] pb-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[23px] font-normal text-[#1d2327]">Sản phẩm</h1>
          <button
            type="button"
            onClick={onAddNew}
            className="cursor-pointer rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1 text-[13px] font-medium text-white hover:border-[#135e96] hover:bg-[#135e96]"
          >
            Thêm sản phẩm mới
          </button>
        </div>
        <div className="text-[13px] text-[#50575e]">
          Tổng cộng: <strong className="text-[#1d2327]">{products.length}</strong> sản phẩm
        </div>
      </div>

      <ProductListToolbar
        categories={categories}
        selectedCategoryId={selectedCategoryId}
        searchKeyword={searchKeyword}
        onCategoryFilterChange={onCategoryFilterChange}
        onSearchChange={onSearchChange}
      />

      <div className="overflow-x-auto border border-[#c3c4c7] bg-white shadow-xs">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-[#c3c4c7] bg-[#f6f7f7] text-[#2c3338]">
              <th className="w-14 px-3 py-2.5 text-center font-semibold">Ảnh</th>
              {COLUMNS.map((column) => (
                <th key={column} className="px-3 py-2.5 font-semibold">
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e5e7]">
            {loading ? (
              <MessageRow>Đang tải danh sách sản phẩm…</MessageRow>
            ) : products.length === 0 ? (
              <MessageRow>Không tìm thấy sản phẩm nào phù hợp.</MessageRow>
            ) : (
              products.map((product) => (
                <ProductRow
                  key={product._id}
                  product={product}
                  categoryName={categoryNameOf(product) ?? ""}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function MessageRow({ children }: { children: ReactNode }) {
  return (
    <tr>
      <td colSpan={COLUMNS.length + 1} className="py-8 text-center text-[#50575e]">
        {children}
      </td>
    </tr>
  );
}
