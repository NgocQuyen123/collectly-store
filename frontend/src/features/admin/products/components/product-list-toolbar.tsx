import type { Category } from "@/features/categories/types";
import type { Brand } from "@/features/products/types";
import { AdminToolbar } from "../../components/admin-toolbar";
import { adminFieldClassName } from "../../components/form-styles";
import { groupCategories } from "../category-groups";
import { PRODUCT_SORTS, type AdminProductFilters, type ProductSort } from "../types";

type ProductListToolbarProps = {
  filters: AdminProductFilters;
  categories: Category[];
  brands: Brand[];
  onChange: (patch: Partial<AdminProductFilters>) => void;
};

const selectClassName = `${adminFieldClassName} w-auto! max-w-60`;

/** Lọc theo danh mục (chọn danh mục cha = gồm mọi danh mục con), thương hiệu, nổi bật; sắp xếp; tìm theo tên / SKU. */
export function ProductListToolbar({ filters, categories, brands, onChange }: ProductListToolbarProps) {
  const { parents, childrenByParent, orphans } = groupCategories(categories);
  return (
    <AdminToolbar
      search={filters.search}
      onSearch={(search) => onChange({ search })}
      placeholder="Tên sản phẩm hoặc SKU…"
      filters={
        <>
          <select
            aria-label="Lọc theo danh mục"
            className={selectClassName}
            value={filters.categoryId}
            onChange={(event) => onChange({ categoryId: event.target.value })}
          >
            <option value="">Tất cả danh mục</option>
            {parents.map((parent) => (
              <optgroup key={parent._id} label={parent.name}>
                <option value={parent._id}>Tất cả {parent.name}</option>
                {(childrenByParent.get(parent._id) ?? []).map((child) => (
                  <option key={child._id} value={child._id}>
                    {child.name}
                  </option>
                ))}
              </optgroup>
            ))}
            {orphans.map((category) => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc theo thương hiệu"
            className={selectClassName}
            value={filters.brandId}
            onChange={(event) => onChange({ brandId: event.target.value })}
          >
            <option value="">Tất cả thương hiệu</option>
            {brands.map((brand) => (
              <option key={brand._id} value={brand._id}>
                {brand.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Sắp xếp"
            className={selectClassName}
            value={filters.sort}
            onChange={(event) => onChange({ sort: event.target.value as ProductSort })}
          >
            {Object.entries(PRODUCT_SORTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <label className="flex cursor-pointer items-center gap-1.5 text-[13px] text-[#2c3338]">
            <input
              type="checkbox"
              checked={filters.featured === "true"}
              onChange={(event) => onChange({ featured: event.target.checked ? "true" : "" })}
            />
            Chỉ sản phẩm nổi bật
          </label>
        </>
      }
    />
  );
}
