"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { AdminAlert } from "../components/admin-alert";
import { CategoryForm } from "./components/category-form";
import { CategoryList } from "./components/category-list";
import { useAdminCategories } from "./hooks/useAdminCategories";

/** Màn quản trị danh mục: danh sách, hoặc form khi đang tạo (/new) / sửa. */
export function AdminCategories({ initialMode = "list" }: { initialMode?: "list" | "create" }) {
  const router = useRouter();
  const state = useAdminCategories(true);

  if (initialMode === "create" || state.editingCategory) {
    return (
      <CategoryForm
        key={state.editingCategory?._id ?? "new"}
        category={state.editingCategory ?? undefined}
        categories={state.categories}
        onCancel={() => {
          state.closeEditor();
          router.push("/admin/categories");
        }}
        onSaveSuccess={(message) => {
          if (initialMode === "create") router.push("/admin/categories");
          else state.handleSaved(message);
        }}
      />
    );
  }

  return (
    <div className="w-full">
      {state.dialog}
      <div className="mb-6 flex items-center gap-3 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Tất cả danh mục</h1>
        <Link
          className="rounded-[3px] border border-[#2271b1] px-3 py-1 text-[13px] text-[#2271b1] hover:bg-white"
          href="/admin/categories/new"
        >
          Thêm danh mục
        </Link>
      </div>
      {state.error && <AdminAlert>{state.error}</AdminAlert>}
      {state.notice && <AdminAlert tone="success">{state.notice}</AdminAlert>}
      <CategoryList
        categories={state.categories}
        loading={state.loading}
        deletingId={state.deletingId}
        onEdit={state.startEdit}
        onDelete={(category) => void state.remove(category)}
      />
    </div>
  );
}
