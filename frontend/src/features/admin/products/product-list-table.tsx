"use client";

import { useMemo } from "react";
import type { Category } from "@/features/categories/types";
import type { Product } from "@/features/products/types";
import { formatVND } from "./types";

interface ProductListTableProps {
  products: Product[];
  categories: Category[];
  loading: boolean;
  searchKeyword: string;
  selectedCategoryId: string;
  onSearchChange: (keyword: string) => void;
  onCategoryFilterChange: (catId: string) => void;
  onAddNew: () => void;
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
}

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
  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c._id, c.name));
    return map;
  }, [categories]);

  const parentCategories = useMemo(
    () => categories.filter((c) => !c.parentId),
    [categories],
  );
  const childMap = useMemo(() => {
    const map = new Map<string, Category[]>();
    categories.forEach((c) => {
      if (c.parentId) {
        const list = map.get(c.parentId) || [];
        list.push(c);
        map.set(c.parentId, list);
      }
    });
    return map;
  }, [categories]);

  return (
    <div className="w-full space-y-4">
      {/* Title & Add button */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#c3c4c7] pb-3">
        <div className="flex items-center gap-3">
          <h1 className="text-[23px] font-normal text-[#1d2327]">Sản phẩm</h1>
          <button
            type="button"
            onClick={onAddNew}
            className="rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1 text-[13px] font-medium text-white hover:border-[#135e96] hover:bg-[#135e96] cursor-pointer"
          >
            Thêm sản phẩm mới
          </button>
        </div>
        <div className="text-[13px] text-[#50575e]">
          Tổng cộng: <strong className="text-[#1d2327]">{products.length}</strong> sản phẩm
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 border border-[#c3c4c7]">
        <div className="flex flex-wrap items-center gap-2">
          {/* Category filter */}
          <select
            value={selectedCategoryId}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="h-8 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] text-[#2c3338] outline-none focus:border-[#2271b1] cursor-pointer"
          >
            <option value="">Tất cả danh mục</option>
            {parentCategories.map((parent) => {
              const children = childMap.get(parent._id) || [];
              if (children.length === 0) return null;
              return (
                <optgroup key={parent._id} label={parent.name}>
                  {children.map((child) => (
                    <option key={child._id} value={child._id}>
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>

        {/* Search */}
        <div className="flex items-center gap-1.5">
          <input
            type="search"
            value={searchKeyword}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Tìm theo tên sản phẩm…"
            className="h-8 w-60 rounded-[2px] border border-[#8c8f94] px-2.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto border border-[#c3c4c7] bg-white shadow-xs">
        <table className="w-full text-left border-collapse text-[13px]">
          <thead>
            <tr className="border-b border-[#c3c4c7] bg-[#f6f7f7] text-[#2c3338]">
              <th className="py-2.5 px-3 w-14 text-center font-semibold">Ảnh</th>
              <th className="py-2.5 px-3 font-semibold">Tên sản phẩm</th>
              <th className="py-2.5 px-3 font-semibold">Danh mục</th>
              <th className="py-2.5 px-3 font-semibold">Biến thể & Kho</th>
              <th className="py-2.5 px-3 font-semibold">Giá bán</th>
              <th className="py-2.5 px-3 font-semibold">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e5e7]">
            {loading ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#50575e]">
                  Đang tải danh sách sản phẩm…
                </td>
              </tr>
            ) : products.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#50575e]">
                  Không tìm thấy sản phẩm nào phù hợp.
                </td>
              </tr>
            ) : (
              products.map((product) => {
                let thumbUrl = "";
                for (const v of product.variants) {
                  if (v.color?.images?.[0]?.url) {
                    thumbUrl = v.color.images[0].url;
                    break;
                  }
                }

                const catName =
                  typeof product.categoryId === "object"
                    ? product.categoryId?.name
                    : categoryMap.get(product.categoryId) || "Chưa phân loại";

                const prices = product.variants.map((v) => v.price).filter((p) => typeof p === "number");
                const minPrice = prices.length ? Math.min(...prices) : 0;
                const maxPrice = prices.length ? Math.max(...prices) : 0;
                const priceLabel =
                  minPrice === maxPrice
                    ? formatVND(minPrice)
                    : `${formatVND(minPrice)} – ${formatVND(maxPrice)}`;

                const totalStock = product.variants.reduce((acc, v) => acc + (v.stock || 0), 0);

                return (
                  <tr key={product._id} className="group hover:bg-[#f6f7f7] transition-colors">
                    {/* Thumbnail */}
                    <td className="py-2 px-3 text-center align-middle">
                      <div className="size-11 mx-auto rounded-[2px] border border-[#dcdcde] bg-[#f0f0f1] overflow-hidden flex items-center justify-center">
                        {thumbUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={thumbUrl}
                            alt={product.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          <span className="text-xs text-[#8c8f94]">Không ảnh</span>
                        )}
                      </div>
                    </td>

                    {/* Product Name & Quick Actions */}
                    <td className="py-2.5 px-3 align-top min-w-[200px]">
                      <div className="font-semibold text-[#1d2327]">
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          className="hover:text-[#2271b1] text-left cursor-pointer"
                        >
                          {product.name}
                        </button>
                      </div>
                      <div className="font-mono text-[11px] text-[#646970] truncate max-w-xs">
                        slug: /{product.slug}
                      </div>
                      {/* WP Row Actions */}
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-[#2271b1]">
                        <button
                          type="button"
                          onClick={() => onEdit(product)}
                          className="hover:underline cursor-pointer"
                        >
                          Chỉnh sửa
                        </button>
                        <span className="text-[#dcdcde]">|</span>
                        <button
                          type="button"
                          onClick={() => onDelete(product)}
                          className="text-[#b32d2e] hover:underline cursor-pointer"
                        >
                          Xóa
                        </button>
                      </div>
                    </td>

                    {/* Category */}
                    <td className="py-2.5 px-3 align-top text-[#2c3338]">
                      <span className="rounded bg-[#f0f0f1] px-2 py-0.5 text-xs font-medium">
                        {catName}
                      </span>
                    </td>

                    {/* Variants & Stock */}
                    <td className="py-2.5 px-3 align-top text-[#2c3338]">
                      <div>{product.variants.length} phiên bản</div>
                      <div className="text-xs text-[#646970]">Tổng kho: {totalStock}</div>
                    </td>

                    {/* Price */}
                    <td className="py-2.5 px-3 align-top font-medium text-[#1d2327]">
                      {priceLabel}
                    </td>

                    {/* Status */}
                    <td className="py-2.5 px-3 align-top">
                      {product.isActive ? (
                        <span className="inline-flex items-center gap-1 rounded bg-[#edf5e0] px-2 py-0.5 text-[11px] font-medium text-[#007017]">
                          <span className="size-1.5 rounded-full bg-[#00a32a]" />
                          Đang bán
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-[#f0f0f1] px-2 py-0.5 text-[11px] font-medium text-[#50575e]">
                          <span className="size-1.5 rounded-full bg-[#8c8f94]" />
                          Bản nháp
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
