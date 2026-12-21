"use client";

import type { Category } from "@/features/categories/types";
import { MetaBox } from "../../components/meta-box";
import { groupCategories } from "../category-groups";

interface CategoryTreeProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
}

/** Hộp chọn danh mục dạng cây; chọn được cả danh mục gốc lẫn danh mục con. */
export function CategoryTree({ categories, selectedCategoryId, onSelectCategory }: CategoryTreeProps) {
  const { parents, childrenByParent, orphans } = groupCategories(categories);

  return (
    <MetaBox title="Danh mục sản phẩm">
      {categories.length === 0 ? (
        <p className="text-[12px] text-[#50575e]">Chưa có danh mục nào. Hãy tạo danh mục trước.</p>
      ) : (
        <div className="max-h-56 overflow-y-auto rounded-[2px] border border-[#dcdcde] bg-[#fbfbfb] p-3 text-[13px]">
          <ul className="space-y-3">
            {parents.map((parent) => {
              const children = childrenByParent.get(parent._id) ?? [];
              return (
                <li key={parent._id} className="space-y-1.5">
                  <CategoryRadio
                    category={parent}
                    selectedCategoryId={selectedCategoryId}
                    onSelectCategory={onSelectCategory}
                    root
                  />
                  {children.length > 0 && (
                    <ChildCategoryList
                      categories={children}
                      selectedCategoryId={selectedCategoryId}
                      onSelectCategory={onSelectCategory}
                    />
                  )}
                </li>
              );
            })}

            {orphans.length > 0 && (
              <li className="space-y-1.5 pt-1">
                <div className="font-medium text-[#1d2327]">Danh mục khác</div>
                <ChildCategoryList
                  categories={orphans}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={onSelectCategory}
                />
              </li>
            )}
          </ul>
        </div>
      )}
      <p className="mt-2 text-[11px] text-[#50575e]">
        💡 Chọn danh mục gốc nếu sản phẩm không thuộc danh mục con nào; sản phẩm vẫn hiện khi xem danh mục gốc.
      </p>
    </MetaBox>
  );
}

function ChildCategoryList({ categories, selectedCategoryId, onSelectCategory }: CategoryTreeProps) {
  return (
    <ul className="ml-2 space-y-1.5 border-l border-[#dcdcde] pl-6">
      {categories.map((child) => (
        <li key={child._id}>
          <CategoryRadio category={child} selectedCategoryId={selectedCategoryId} onSelectCategory={onSelectCategory} />
        </li>
      ))}
    </ul>
  );
}

function CategoryRadio({
  category,
  selectedCategoryId,
  onSelectCategory,
  root = false,
}: {
  category: Category;
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
  root?: boolean;
}) {
  const isSelected = selectedCategoryId === category._id;
  return (
    <label
      className={`flex cursor-pointer items-center gap-2 py-0.5 transition-colors ${
        root ? "text-[13px] font-medium" : "text-[12.5px]"
      } ${isSelected ? "font-semibold text-[#2271b1]" : "text-[#2c3338] hover:text-[#2271b1]"}`}
    >
      <input
        type="radio"
        name="product-category"
        value={category._id}
        checked={isSelected}
        onChange={() => onSelectCategory(category._id)}
        className="size-3.5 cursor-pointer border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1]"
      />
      {root && <FolderIcon />}
      <span>{category.name}</span>
      {root && <span className="text-[11px] font-normal text-[#8c8f94]">(Gốc)</span>}
    </label>
  );
}

function FolderIcon() {
  return (
    <svg className="size-3.5 text-[#8c8f94]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
    </svg>
  );
}
