"use client";

import type { Category } from "@/features/categories/types";

interface CategoryTreeProps {
  categories: Category[];
  selectedCategoryId: string;
  onSelectCategory: (id: string) => void;
}

export function CategoryTree({
  categories,
  selectedCategoryId,
  onSelectCategory,
}: CategoryTreeProps) {
  const parentCategories = categories.filter((c) => !c.parentId);
  const parentIds = new Set(parentCategories.map((c) => c._id));

  const childMap = new Map<string, Category[]>();
  const ungroupedChildren: Category[] = [];

  for (const cat of categories) {
    if (cat.parentId) {
      if (parentIds.has(cat.parentId)) {
        const list = childMap.get(cat.parentId) || [];
        list.push(cat);
        childMap.set(cat.parentId, list);
      } else {
        ungroupedChildren.push(cat);
      }
    }
  }

  return (
    <div className="border border-[#c3c4c7] bg-white">
      <div className="border-b border-[#dcdcde] px-4 py-3 font-semibold text-[13px] text-[#1d2327]">
        Danh mục sản phẩm
      </div>
      <div className="p-4">
        {categories.length === 0 ? (
          <p className="text-[12px] text-[#50575e]">Chưa có danh mục nào. Hãy tạo danh mục trước.</p>
        ) : (
          <div className="max-h-56 overflow-y-auto rounded-[2px] border border-[#dcdcde] bg-[#fbfbfb] p-3 text-[13px]">
            <ul className="space-y-3">
              {parentCategories.map((parent) => {
                const children = childMap.get(parent._id) || [];
                return (
                  <li key={parent._id} className="space-y-1.5">
                    <div className="flex items-center gap-2 font-medium text-[#1d2327]">
                      <svg
                        className="size-3.5 text-[#8c8f94]"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z" />
                      </svg>
                      <span>{parent.name}</span>
                      <span className="text-[11px] font-normal text-[#8c8f94]">(Gốc)</span>
                    </div>

                    {children.length === 0 ? (
                      <p className="pl-6 text-[11px] italic text-[#8c8f94]">
                        Chưa có danh mục con
                      </p>
                    ) : (
                      <ul className="space-y-1.5 pl-6 border-l border-[#dcdcde] ml-2">
                        {children.map((child) => {
                          const isSelected = selectedCategoryId === child._id;
                          return (
                            <li key={child._id}>
                              <label
                                className={`flex cursor-pointer items-center gap-2 py-0.5 text-[12.5px] transition-colors ${
                                  isSelected
                                    ? "font-semibold text-[#2271b1]"
                                    : "text-[#2c3338] hover:text-[#2271b1]"
                                }`}
                              >
                                <input
                                  type="radio"
                                  name="product-category"
                                  value={child._id}
                                  checked={isSelected}
                                  onChange={() => onSelectCategory(child._id)}
                                  className="size-3.5 border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1] cursor-pointer"
                                />
                                <span>{child.name}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </li>
                );
              })}

              {ungroupedChildren.length > 0 && (
                <li className="space-y-1.5 pt-1">
                  <div className="font-medium text-[#1d2327]">Danh mục khác</div>
                  <ul className="space-y-1.5 pl-6 border-l border-[#dcdcde] ml-2">
                    {ungroupedChildren.map((child) => (
                      <li key={child._id}>
                        <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[12.5px] text-[#2c3338] hover:text-[#2271b1]">
                          <input
                            type="radio"
                            name="product-category"
                            value={child._id}
                            checked={selectedCategoryId === child._id}
                            onChange={() => onSelectCategory(child._id)}
                            className="size-3.5 border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1] cursor-pointer"
                          />
                          <span>{child.name}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </li>
              )}
            </ul>
          </div>
        )}
        <p className="mt-2 text-[11px] text-[#50575e]">
          💡 <span className="font-medium">Lưu ý:</span> Chỉ danh mục con mới được phép chọn.
        </p>
      </div>
    </div>
  );
}
