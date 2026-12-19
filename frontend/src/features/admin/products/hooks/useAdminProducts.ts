"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Product } from "@/features/products/types";
import { errorText } from "@/lib/api";
import { useApiQuery } from "@/lib/use-api-query";
import {
  createAdminProduct,
  getAdminBrands,
  getAdminCategories,
  getAdminProduct,
  updateAdminProduct,
  type CreateProductPayload,
} from "../api";
import { productToFormState } from "../product-form-model";
import type { ProductFormState } from "../types";

export type ProductsViewMode = "list" | "create" | "edit";

/**
 * Điều phối màn sản phẩm admin: chuyển giữa list / create / edit, tải danh mục + thương hiệu cho form,
 * lưu sản phẩm. Danh sách (lọc, hàng loạt, Excel) nằm trong `useProductList`.
 */
export function useAdminProducts(initialMode: "list" | "create") {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ProductsViewMode>(initialMode);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [initialFormData, setInitialFormData] = useState<ProductFormState | undefined>();
  /** Tăng sau mỗi lần lưu để danh sách tải lại. */
  const [version, setVersion] = useState(0);
  const categories = useApiQuery("admin-product-categories", () => getAdminCategories());
  const brands = useApiQuery("admin-product-brands", () => getAdminBrands());

  // Đồng bộ khi route đổi giữa /admin/products và /admin/products/new.
  const [syncedInitialMode, setSyncedInitialMode] = useState(initialMode);
  if (syncedInitialMode !== initialMode) {
    setSyncedInitialMode(initialMode);
    setViewMode(initialMode);
  }

  function resetMessages() {
    setError("");
    setNotice("");
  }

  /** Về danh sách: trang /new thì đổi route, trang list thì đổi view. */
  function backToList(afterSave: boolean) {
    if (initialMode === "create") {
      router.push("/admin/products");
      return;
    }
    setViewMode("list");
    setEditingProduct(null);
    if (afterSave) setVersion((value) => value + 1);
  }

  return {
    viewMode,
    version,
    categories: categories.data ?? [],
    brands: brands.data ?? [],
    opening,
    error: error || categories.error || brands.error || "",
    notice,
    dismissError: () => setError(""),
    dismissNotice: () => setNotice(""),
    editingProduct,
    initialFormData,
    startCreate() {
      setEditingProduct(null);
      setInitialFormData(undefined);
      resetMessages();
      if (initialMode === "list") router.push("/admin/products/new");
      else setViewMode("create");
    },
    async startEdit(id: string) {
      resetMessages();
      setOpening(true);
      try {
        const full = await getAdminProduct(id);
        setEditingProduct(full);
        setInitialFormData(productToFormState(full));
        setViewMode("edit");
      } catch (cause) {
        setError(errorText(cause, "Không tải được chi tiết sản phẩm."));
      } finally {
        setOpening(false);
      }
    },
    cancelForm: () => backToList(false),
    handleSaveSuccess(message: string) {
      setNotice(message);
      setError("");
      backToList(true);
    },
    save(payload: CreateProductPayload) {
      if (viewMode === "edit" && editingProduct?._id) return updateAdminProduct(editingProduct._id, payload);
      return createAdminProduct(payload);
    },
  };
}
