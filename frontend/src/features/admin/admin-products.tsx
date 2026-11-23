"use client";

import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Category } from "@/features/categories/types";
import type { Product } from "@/features/products/types";
import { createAdminProduct, deleteAdminProduct, getAdminCategories, getAdminProducts } from "./api";

/** Cung cấp danh sách, tạo mới và xóa sản phẩm trong khu vực quản trị. */
export function AdminProducts() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  /** Tải sản phẩm và danh mục để hiển thị và chọn danh mục khi tạo mới. */
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [productList, categoryList] = await Promise.all([getAdminProducts(), getAdminCategories()]);
      setProducts(productList);
      setCategories(categoryList);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadData(); }, [loadData]);

  /** Tạo sản phẩm với một phiên bản đầu tiên rồi làm mới danh sách. */
  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    try {
      await createAdminProduct({
        name: String(formData.get("name")).trim(),
        slug: String(formData.get("slug")).trim(),
        categoryId: String(formData.get("categoryId")),
        description: String(formData.get("description") ?? "").trim(),
        variants: [{
          sku: String(formData.get("sku")).trim(),
          price: Number(formData.get("price")),
          stock: Number(formData.get("stock")),
        }],
      });
      form.reset();
      setNotice("Đã tạo sản phẩm.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể tạo sản phẩm.");
    } finally {
      setBusy(false);
    }
  }

  /** Xóa sản phẩm đã chọn sau khi xác nhận thao tác. */
  async function handleDelete(product: Product) {
    if (!window.confirm(`Xóa sản phẩm “${product.name}”?`)) return;
    setError("");
    setNotice("");
    try {
      await deleteAdminProduct(product._id);
      setNotice("Đã xóa sản phẩm.");
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa sản phẩm.");
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 border-b border-[#c3c4c7] pb-4">
        <h1 className="text-[23px] font-normal">Sản phẩm</h1>
        <p className="mt-1 text-[13px] text-[#50575e]">Thêm sản phẩm và quản lý những sản phẩm đang hiển thị.</p>
      </div>

      {error && <p className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{error}</p>}
      {notice && <p className="mb-4 border-l-4 border-[#00a32a] bg-white px-4 py-3 text-[13px] text-[#3c434a]">{notice}</p>}

      <form className="mb-7 grid gap-3 border border-[#c3c4c7] bg-white p-5 sm:grid-cols-2 lg:grid-cols-3" onSubmit={handleCreate}>
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="name" placeholder="Tên sản phẩm" required />
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="slug" placeholder="duong-dan-san-pham" required />
        <select className="h-9 rounded-[2px] border border-[#8c8f94] bg-white px-2 text-[13px] outline-none focus:border-[#2271b1]" name="categoryId" required defaultValue="">
          <option disabled value="">Chọn danh mục</option>
          {categories.map((category) => <option key={category._id} value={category._id}>{category.name}</option>)}
        </select>
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="sku" placeholder="Mã SKU" required />
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="price" type="number" min="0" step="1000" placeholder="Giá (VNĐ)" required />
        <input className="h-9 rounded-[2px] border border-[#8c8f94] px-2 text-[13px] outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1]" name="stock" type="number" min="0" placeholder="Tồn kho" required />
        <textarea className="min-h-20 rounded-[2px] border border-[#8c8f94] px-2 py-2 text-[13px] outline-none focus:border-[#2271b1] sm:col-span-2 lg:col-span-3" name="description" placeholder="Mô tả sản phẩm (tùy chọn)" />
        <button className="w-fit rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:border-[#135e96] hover:bg-[#135e96] disabled:cursor-not-allowed disabled:opacity-60 sm:col-span-2 lg:col-span-3" disabled={busy || categories.length === 0}>
          {busy ? "Đang tạo…" : categories.length ? "Thêm sản phẩm" : "Hãy tạo danh mục trước"}
        </button>
      </form>

      <section className="overflow-hidden border border-[#c3c4c7] bg-white">
        <div className="border-b border-[#dcdcde] px-4 py-3 text-[14px] font-semibold">Danh sách sản phẩm</div>
        {loading ? <p className="p-4 text-[13px] text-[#50575e]">Đang tải sản phẩm…</p> : products.length === 0 ? (
          <p className="p-4 text-[13px] text-[#50575e]">Chưa có sản phẩm đang hiển thị.</p>
        ) : (
          <ul className="divide-y divide-[#e5e5e7]">
            {products.map((product) => {
              const price = product.variants.length ? Math.min(...product.variants.map((variant) => variant.price)) : 0;
              const categoryName = typeof product.categoryId === "string" ? "" : product.categoryId?.name;
              return (
              <li className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-[#f6f7f7]" key={product._id}>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{product.name}</p>
                    <p className="mt-1 truncate text-xs text-[#646970]">{categoryName || "Chưa phân loại"} · {price.toLocaleString("vi-VN")} ₫</p>
                  </div>
                  <button className="shrink-0 text-[13px] text-[#b32d2e] hover:underline" onClick={() => void handleDelete(product)} type="button">
                    Xóa
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
