"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Category } from "@/features/categories/types";
import { createAdminCategory, deleteAdminCategory, getAdminCategories } from "./api";

/** Cung cấp danh sách, tạo mới và xóa danh mục trong khu vực quản trị. */
export function AdminCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  /** Đọc danh mục từ backend và cập nhật trạng thái tải trang. */
  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      setCategories(await getAdminCategories());
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được danh mục.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadCategories(); }, [loadCategories]);

  /** Kiểm tra dữ liệu biểu mẫu, tạo danh mục và tải lại danh sách. */
  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      await createAdminCategory({
        name: String(formData.get("name")).trim(),
        slug: String(formData.get("slug")).trim(),
        image: String(formData.get("image") ?? "").trim() || undefined,
        order: Number(formData.get("order") || 0),
      });
      form.reset();
      setNotice("Đã tạo danh mục.");
      await loadCategories();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo danh mục.");
    } finally {
      setBusy(false);
    }
  }

  /** Xóa danh mục đã chọn và đồng bộ lại danh sách. */
  async function handleDelete(category: Category) {
    if (!window.confirm(`Xóa danh mục “${category.name}”?`)) return;
    setError("");
    setNotice("");
    try {
      await deleteAdminCategory(category._id);
      setNotice("Đã xóa danh mục.");
      await loadCategories();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa danh mục.");
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Danh mục</h1>
        <p className="mt-1 text-[13px] text-[#50575e]">Tạo và xóa danh mục sản phẩm.</p>
      </div>

      {error && <p className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{error}</p>}
      {notice && <p className="mb-4 border-l-4 border-[#00a32a] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{notice}</p>}

      <form className="mb-7 grid gap-3 border border-[#c3c4c7] bg-white p-5 sm:grid-cols-2 lg:grid-cols-4" onSubmit={handleCreate}>
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="name" placeholder="Tên danh mục" required />
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="slug" placeholder="duong-dan" required />
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="image" placeholder="URL hình ảnh (tùy chọn)" />
        <button className="w-fit rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:border-[#135e96] hover:bg-[#135e96] disabled:opacity-60" disabled={busy}>
          {busy ? "Đang tạo…" : "Thêm danh mục"}
        </button>
        <label className="text-xs text-[#646970] sm:col-span-2 lg:col-span-4">
          Thứ tự hiển thị
          <input className="ml-3 h-8 w-24 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] text-[#1d2327]" name="order" type="number" min="0" defaultValue="0" />
        </label>
      </form>

      <section className="overflow-hidden border border-[#c3c4c7] bg-white">
        <div className="border-b border-[#dcdcde] px-4 py-3 text-[14px] font-semibold">Danh sách danh mục</div>
        {loading ? <p className="p-4 text-[13px] text-[#50575e]">Đang tải danh mục…</p> : categories.length === 0 ? (
          <p className="p-4 text-[13px] text-[#50575e]">Chưa có danh mục nào.</p>
        ) : (
          <ul className="divide-y divide-[#e5e5e7]">
            {categories.map((category) => (
              <li className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#f6f7f7]" key={category._id}>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-medium">{category.name}</p>
                  <p className="mt-1 truncate text-xs text-[#646970]">/{category.slug} · thứ tự {category.order ?? 0}</p>
                </div>
                <button className="shrink-0 text-[13px] text-[#b32d2e] hover:underline" onClick={() => void handleDelete(category)} type="button">
                  Xóa
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
