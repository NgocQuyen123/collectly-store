import type { Category } from "@/features/categories/types";
import { groupCategories } from "../category-groups";

type ProductListToolbarProps = {
  categories: Category[];
  selectedCategoryId: string;
  searchKeyword: string;
  onCategoryFilterChange: (categoryId: string) => void;
  onSearchChange: (keyword: string) => void;
};

/** Lọc theo danh mục con (nhóm theo danh mục cha) và tìm theo tên. */
export function ProductListToolbar({
  categories,
  selectedCategoryId,
  searchKeyword,
  onCategoryFilterChange,
  onSearchChange,
}: ProductListToolbarProps) {
  const { parents, childrenByParent } = groupCategories(categories);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-[#c3c4c7] bg-white p-3">
      <select
        aria-label="Lọc theo danh mục"
        value={selectedCategoryId}
        onChange={(event) => onCategoryFilterChange(event.target.value)}
        className="h-8 cursor-pointer rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] text-[#2c3338] outline-none focus:border-[#2271b1]"
      >
        <option value="">Tất cả danh mục</option>
        {parents.map((parent) => {
          const children = childrenByParent.get(parent._id) ?? [];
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

      <input
        type="search"
        aria-label="Tìm sản phẩm"
        value={searchKeyword}
        onChange={(event) => onSearchChange(event.target.value)}
        placeholder="Tìm theo tên sản phẩm…"
        className="h-8 w-60 rounded-[2px] border border-[#8c8f94] px-2.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
      />
    </div>
  );
}
