import type { Category } from "@/features/categories/types";

type CategoryListProps = {
  categories: Category[];
  loading: boolean;
  deletingId: string;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

const messageClassName = "p-4 text-[13px] text-[#50575e]";

/** Hộp "Danh sách danh mục" với ảnh, slug, thứ tự và thao tác. */
export function CategoryList({ categories, loading, deletingId, onEdit, onDelete }: CategoryListProps) {
  return (
    <section className="overflow-hidden border border-[#c3c4c7] bg-white">
      <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[14px] font-semibold">Danh sách danh mục</h2>
      {loading ? (
        <p className={messageClassName}>Đang tải danh mục…</p>
      ) : categories.length === 0 ? (
        <p className={messageClassName}>Chưa có danh mục nào.</p>
      ) : (
        <ul className="divide-y divide-[#e5e5e7]">
          {categories.map((category) => (
            <CategoryRow
              key={category._id}
              category={category}
              disabled={Boolean(deletingId)}
              deleting={deletingId === category._id}
              onEdit={() => onEdit(category)}
              onDelete={() => onDelete(category)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function CategoryRow({
  category,
  disabled,
  deleting,
  onEdit,
  onDelete,
}: {
  category: Category;
  disabled: boolean;
  deleting: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <li className="flex items-center gap-4 px-4 py-3 hover:bg-[#f6f7f7]">
      {category.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="size-12 shrink-0 border border-[#dcdcde] object-contain"
          src={category.image}
          alt={category.name}
        />
      ) : (
        <span className="grid size-12 shrink-0 place-items-center bg-[#f0f0f1] text-xs text-[#646970]">—</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{category.name}</p>
        <p className="mt-1 truncate text-xs text-[#646970]">
          /{category.slug} · thứ tự {category.order ?? 0}
        </p>
      </div>
      <button
        className="text-[13px] text-[#2271b1] hover:underline disabled:opacity-50"
        disabled={disabled}
        onClick={onEdit}
        type="button"
      >
        Chỉnh sửa
      </button>
      <button
        className="shrink-0 text-[13px] text-[#b32d2e] hover:underline disabled:opacity-50"
        disabled={disabled}
        onClick={onDelete}
        type="button"
      >
        {deleting ? "Đang xóa…" : "Xóa"}
      </button>
    </li>
  );
}
