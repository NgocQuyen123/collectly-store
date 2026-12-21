"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApiQuery } from "@/lib/use-api-query";
import { createAdminProduct, getAdminBrands, getAdminCategories, getAdminProduct, updateAdminProduct } from "../api";
import type { CreateProductPayload } from "../api";
import { productToFormState } from "../product-form-model";

export type ProductsViewMode = "list" | "create" | "edit";

/** Đường dẫn trang sửa sản phẩm; id nằm trên URL nên bấm lại "Tất cả sản phẩm" sẽ về danh sách. */
export const adminProductEditPath = (id: string) => `/admin/products?edit=${id}`;

/**
 * Điều phối màn sản phẩm admin. Chế độ suy ra từ URL: `/admin/products/new` = thêm, `?edit=<id>` = sửa,
 * còn lại = danh sách. Danh sách (lọc, hàng loạt, Excel) nằm trong `useProductList`.
 */
export function useAdminProducts(initialMode: "list" | "create") {
  const router = useRouter();
  const editId = useSearchParams().get("edit");
  const viewMode: ProductsViewMode = initialMode === "create" ? "create" : editId ? "edit" : "list";
  const [notice, setNotice] = useState("");
  /** Tăng sau mỗi lần lưu để danh sách tải lại. */
  const [version, setVersion] = useState(0);
  const categories = useApiQuery("admin-product-categories", () => getAdminCategories());
  const brands = useApiQuery("admin-product-brands", () => getAdminBrands());
  const product = useApiQuery(editId && initialMode === "list" ? `admin-product:${editId}` : null, () =>
    getAdminProduct(editId ?? ""),
  );
  // Chỉ dựng lại dữ liệu form khi sản phẩm tải về thay đổi (sau khi lưu), không dựng lại mỗi lần render.
  // `useApiQuery` giữ dữ liệu cũ khi đổi key, nên phải khớp id mới coi là sản phẩm đang sửa.
  const editingProduct = viewMode === "edit" && product.data?._id === editId ? product.data : undefined;
  const initialFormData = useMemo(
    () => (editingProduct ? productToFormState(editingProduct) : undefined),
    [editingProduct],
  );

  // Đổi sản phẩm đang sửa thì xoá thông báo của lần trước.
  const [lastEditId, setLastEditId] = useState(editId);
  if (lastEditId !== editId) {
    setLastEditId(editId);
    setNotice("");
  }

  return {
    viewMode,
    version,
    categories: categories.data ?? [],
    brands: brands.data ?? [],
    error: notice ? "" : product.error || categories.error || brands.error || "",
    notice,
    dismissNotice: () => setNotice(""),
    /** Đang mở trang sửa nhưng chưa tải xong sản phẩm. */
    loadingProduct: viewMode === "edit" && !product.error && !editingProduct,
    editingProduct,
    initialFormData,
    startCreate() {
      setNotice("");
      if (initialMode === "list") router.push("/admin/products/new");
    },
    startEdit(id: string) {
      setNotice("");
      router.push(adminProductEditPath(id));
    },
    /** Quay lại danh sách mà không lưu. */
    cancelForm: () => router.push("/admin/products"),
    handleSaveSuccess(message: string) {
      setNotice(message);
      setVersion((value) => value + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      // Thêm mới xong về danh sách; sửa xong ở lại trang sửa và nạp lại dữ liệu mới nhất.
      if (viewMode === "edit") product.reload();
      else router.push("/admin/products");
    },
    save(payload: CreateProductPayload) {
      if (viewMode === "edit" && editId) return updateAdminProduct(editId, payload);
      return createAdminProduct(payload);
    },
  };
}
