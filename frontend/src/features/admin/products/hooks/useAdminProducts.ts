"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/features/categories/types";
import type { Brand, Product } from "@/features/products/types";
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminBrands,
  getAdminCategories,
  getAdminProduct,
  getAdminProducts,
  updateAdminProduct,
  type CreateProductPayload,
} from "../api";
import { productToFormState } from "../product-form-model";
import type { ProductFormState } from "../types";

export type ProductsViewMode = "list" | "create" | "edit";

const errorMessage = (cause: unknown, fallback: string) => (cause instanceof Error ? cause.message : fallback);

/**
 * Điều phối màn sản phẩm admin: tải danh sách + danh mục, chuyển giữa list / create / edit,
 * xóa sản phẩm và thông báo kết quả.
 */
export function useAdminProducts(initialMode: "list" | "create") {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<ProductsViewMode>(initialMode);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searchKeyword, setSearchKeyword] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [initialFormData, setInitialFormData] = useState<ProductFormState | undefined>();
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Đồng bộ khi route đổi giữa /admin/products và /admin/products/new.
  const [syncedInitialMode, setSyncedInitialMode] = useState(initialMode);
  if (syncedInitialMode !== initialMode) {
    setSyncedInitialMode(initialMode);
    setViewMode(initialMode);
  }

  // Đang tải khi danh sách hiện có chưa ứng với bộ lọc/lần làm mới hiện tại.
  const [reloadToken, setReloadToken] = useState(0);
  const queryKey = `${categoryFilter}|${searchKeyword}|${reloadToken}`;
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const loading = busy || loadedKey !== queryKey;
  const reload = () => setReloadToken((token) => token + 1);

  useEffect(() => {
    let active = true;
    Promise.all([
      getAdminProducts({
        categoryId: categoryFilter || undefined,
        search: searchKeyword || undefined,
      }),
      getAdminCategories(),
      getAdminBrands(),
    ])
      .then(([productList, categoryList, brandList]) => {
        if (!active) return;
        setProducts(productList);
        setCategories(categoryList);
        setBrands(brandList);
        setError("");
      })
      .catch((cause: unknown) => {
        if (active) setError(errorMessage(cause, "Không tải được danh sách sản phẩm."));
      })
      .finally(() => {
        if (active) setLoadedKey(queryKey);
      });
    return () => {
      active = false;
    };
  }, [searchKeyword, categoryFilter, queryKey]);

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
    if (afterSave) reload();
    else setEditingProduct(null);
  }

  function startCreate() {
    setEditingProduct(null);
    setInitialFormData(undefined);
    resetMessages();
    if (initialMode === "list") router.push("/admin/products/new");
    else setViewMode("create");
  }

  async function startEdit(product: Product) {
    resetMessages();
    setBusy(true);
    try {
      const full = await getAdminProduct(product._id);
      setEditingProduct(full);
      setInitialFormData(productToFormState(full));
      setViewMode("edit");
    } catch (cause) {
      setError(errorMessage(cause, "Không tải được chi tiết sản phẩm."));
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deletingProduct) return;
    setIsDeleting(true);
    resetMessages();
    try {
      const result = await deleteAdminProduct(deletingProduct._id);
      setNotice(
        result.hidden
          ? (result.message ?? `Sản phẩm “${deletingProduct.name}” đã có đơn hàng nên được chuyển sang ẩn.`)
          : `Đã xóa vĩnh viễn sản phẩm “${deletingProduct.name}”.`,
      );
      setDeletingProduct(null);
      reload();
    } catch (cause) {
      setError(errorMessage(cause, "Không thể xóa sản phẩm."));
    } finally {
      setIsDeleting(false);
    }
  }

  function save(payload: CreateProductPayload) {
    if (viewMode === "edit" && editingProduct?._id) return updateAdminProduct(editingProduct._id, payload);
    return createAdminProduct(payload);
  }

  return {
    viewMode,
    products,
    categories,
    brands,
    loading,
    error,
    notice,
    dismissError: () => setError(""),
    dismissNotice: () => setNotice(""),
    searchKeyword,
    setSearchKeyword,
    categoryFilter,
    setCategoryFilter,
    editingProduct,
    initialFormData,
    startCreate,
    startEdit,
    cancelForm: () => backToList(false),
    handleSaveSuccess(message: string) {
      setNotice(message);
      setError("");
      backToList(true);
    },
    save,
    deletingProduct,
    isDeleting,
    requestDelete: setDeletingProduct,
    cancelDelete: () => {
      if (!isDeleting) setDeletingProduct(null);
    },
    confirmDelete,
  };
}
