import type { Category } from "@/features/categories/types";

export type CategoryGroups = {
  parents: Category[];
  childrenByParent: Map<string, Category[]>;
  /** Danh mục con có parentId không trỏ tới danh mục cha nào đang tồn tại. */
  orphans: Category[];
};

/** Gom danh mục thành cây 2 cấp (cha → con). */
export function groupCategories(categories: Category[]): CategoryGroups {
  const parents = categories.filter((category) => !category.parentId);
  const parentIds = new Set(parents.map((category) => category._id));
  const childrenByParent = new Map<string, Category[]>();
  const orphans: Category[] = [];

  for (const category of categories) {
    if (!category.parentId) continue;
    if (parentIds.has(category.parentId)) {
      childrenByParent.set(category.parentId, [...(childrenByParent.get(category.parentId) ?? []), category]);
    } else {
      orphans.push(category);
    }
  }

  return { parents, childrenByParent, orphans };
}
