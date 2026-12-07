"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Category } from "@/features/categories/types";
import { deleteAdminCategory, getAdminCategories } from "./api";
import { CategoryForm } from "./categories/category-form";

export function AdminCategories({ initialMode = "list" }: { initialMode?: "list" | "create" }) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (initialMode !== "list") return;
    let active = true;
    getAdminCategories().then((data) => {
      if (active) setCategories(data);
    }).catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : "Không tải được danh mục.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialMode]);

  async function handleDelete(category: Category) {
    if (!window.confirm(`Xóa danh mục “${category.name}”?`)) return;
    setDeletingId(category._id);
    setError("");
    setNotice("");
    try {
      await deleteAdminCategory(category._id);
      setCategories((items) => items.filter((item) => item._id !== category._id));
      setNotice("Đã xóa danh mục.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa danh mục.");
    } finally {
      setDeletingId("");
    }
  }

  if (initialMode === "create" || editingCategory) {
    return <CategoryForm key={editingCategory?._id ?? "new"} category={editingCategory ?? undefined}
      onCancel={() => { setEditingCategory(null); router.push("/admin/categories"); }}
      onSaveSuccess={(message) => {
        if (initialMode === "create") { router.push("/admin/categories"); return; }
        setEditingCategory(null);
        setNotice(message);
        setLoading(true);
        getAdminCategories().then(setCategories).catch((cause: unknown) => {
          setError(cause instanceof Error ? cause.message : "Không tải được danh mục.");
        }).finally(() => setLoading(false));
      }} />;
  }

  return (
    <div className="w-full">
      <div className="mb-6 flex items-center gap-3 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Tất cả danh mục</h1>
        <Link className="rounded-[3px] border border-[#2271b1] px-3 py-1 text-[13px] text-[#2271b1] hover:bg-white" href="/admin/categories/new">Thêm danh mục</Link>
      </div>
      {error && <p role="alert" className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px]">{error}</p>}
      {notice && <p role="status" className="mb-4 border-l-4 border-[#00a32a] bg-white px-4 py-3 text-[13px]">{notice}</p>}
      <section className="overflow-hidden border border-[#c3c4c7] bg-white">
        <h2 className="border-b border-[#dcdcde] px-4 py-3 text-[14px] font-semibold">Danh sách danh mục</h2>
        {loading ? <p className="p-4 text-[13px] text-[#50575e]">Đang tải danh mục…</p> : categories.length === 0 ? <p className="p-4 text-[13px] text-[#50575e]">Chưa có danh mục nào.</p> : (
          <ul className="divide-y divide-[#e5e5e7]">
            {categories.map((category) => (
              <li className="flex items-center gap-4 px-4 py-3 hover:bg-[#f6f7f7]" key={category._id}>
                {category.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="size-12 shrink-0 border border-[#dcdcde] object-contain" src={category.image} alt={category.name} />
                ) : <span className="grid size-12 shrink-0 place-items-center bg-[#f0f0f1] text-xs text-[#646970]">—</span>}
                <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-medium">{category.name}</p><p className="mt-1 truncate text-xs text-[#646970]">/{category.slug} · thứ tự {category.order ?? 0}</p></div>
                <button className="text-[13px] text-[#2271b1] hover:underline disabled:opacity-50" disabled={Boolean(deletingId)} onClick={() => { setError(""); setNotice(""); setEditingCategory(category); }} type="button">Chỉnh sửa</button>
                <button className="shrink-0 text-[13px] text-[#b32d2e] hover:underline disabled:opacity-50" disabled={Boolean(deletingId)} onClick={() => void handleDelete(category)} type="button">{deletingId === category._id ? "Đang xóa…" : "Xóa"}</button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
