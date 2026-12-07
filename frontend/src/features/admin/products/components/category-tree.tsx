"use client";

import type { Category } from "@/features/categories/types";
import { MetaBox } from "../../components/meta-box";
import { groupCategories } from "../category-groups";

interface CategoryTreeProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
}

/** Hộp chọn danh mục dạng cây; chỉ danh mục con được chọn. */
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
                  <div className="flex items-center gap-2 font-medium text-[#1d2327]">
                    <FolderIcon />
                    <span>{parent.name}</span>
                    <span className="text-[11px] font-normal text-[#8c8f94]">(Gốc)</span>
                  </div>
                  {children.length === 0 ? (
                    <p className="pl-6 text-[11px] italic text-[#8c8f94]">Chưa có danh mục con</p>
                  ) : (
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
        💡 <span className="font-medium">Lưu ý:</span> Chỉ danh mục con mới được phép chọn.
      </p>
    </MetaBox>
  );
}

function ChildCategoryList({ categories, selectedCategoryId, onSelectCategory }: CategoryTreeProps) {
  return (
    <ul className="ml-2 space-y-1.5 border-l border-[#dcdcde] pl-6">
      {categories.map((child) => {
        const isSelected = selectedCategoryId === child._id;
        return (
          <li key={child._id}>
            <label
              className={`flex cursor-pointer items-center gap-2 py-0.5 text-[12.5px] transition-colors ${
                isSelected ? "font-semibold text-[#2271b1]" : "text-[#2c3338] hover:text-[#2271b1]"
              }`}
            >
              <input
                type="radio"
                name="product-category"
                value={child._id}
                checked={isSelected}
                onChange={() => onSelectCategory(child._id)}
                className="size-3.5 cursor-pointer border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1]"
              />
              <span>{child.name}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );
}

function FolderIcon() {
  return (
    <svg className="size-3.5 text-[#8c8f94]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
    </svg>
  );
}
