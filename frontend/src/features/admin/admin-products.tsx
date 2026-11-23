"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { Category } from "@/features/categories/types";
import type { Product } from "@/features/products/types";
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminCategories,
  getAdminProduct,
  getAdminProducts,
  updateAdminProduct,
} from "./api";
import { DeleteConfirmModal } from "./products/delete-confirm-modal";
import { ProductForm } from "./products/product-form";
import { ProductListTable } from "./products/product-list-table";
import type { ProductFormState } from "./products/types";

interface AdminProductsProps {
  initialMode?: "list" | "create";
}

export function AdminProducts({ initialMode = "list" }: AdminProductsProps) {
  const router = useRouter();
  const [viewMode, setViewMode] = useState<"list" | "create" | "edit">(initialMode);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Filters for List Table
  const [searchKeyword, setSearchKeyword] = useState("");
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState("");

  // State for Editing
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [initialFormData, setInitialFormData] = useState<ProductFormState | undefined>();

  // State for Delete Confirmation Modal
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Sync initialMode if prop changes (e.g. navigating to /admin/products/new)
  useEffect(() => {
    setViewMode(initialMode);
  }, [initialMode]);

  // Fetch product list and categories
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [productList, categoryList] = await Promise.all([
        getAdminProducts({
          categoryId: selectedCategoryFilter || undefined,
          search: searchKeyword || undefined,
          includeInactive: true,
        }),
        getAdminCategories(),
      ]);
      setProducts(productList);
      setCategories(categoryList);
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được danh sách sản phẩm.");
    } finally {
      setLoading(false);
    }
  }, [searchKeyword, selectedCategoryFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Navigate to Create mode (synced with route /admin/products/new)
  function handleAddNew() {
    setEditingProduct(null);
    setInitialFormData(undefined);
    setError("");
    setNotice("");
    if (initialMode === "list") {
      router.push("/admin/products/new");
    } else {
      setViewMode("create");
    }
  }

  // Navigate to Edit mode
  async function handleEdit(product: Product) {
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const full = await getAdminProduct(product._id);
      setEditingProduct(full);

      const formState: ProductFormState = {
        name: full.name,
        slug: full.slug,
        categoryId:
          typeof full.categoryId === "object" && full.categoryId !== null
            ? full.categoryId._id
            : String(full.categoryId),
        description: full.description || "",
        isActive: full.isActive ?? true,
        variants: full.variants.map((v, i) => {
          const optionsList: { key: string; value: string }[] = [];
          if (v.options && typeof v.options === "object") {
            Object.entries(v.options).forEach(([k, val]) => {
              optionsList.push({ key: k, value: String(val) });
            });
          }

          return {
            id: Math.random().toString(36).slice(2),
            sku: v.sku,
            price: v.price,
            stock: v.stock,
            options: optionsList,
            color: {
              name: v.color?.name || "",
              hex: v.color?.hex || "#000000",
              images: (v.color?.images || []).map((img) => ({
                id: Math.random().toString(36).slice(2),
                url: img.url,
                alt: img.alt,
              })),
            },
            isExpanded: i === 0,
          };
        }),
      };

      setInitialFormData(formState);
      setViewMode("edit");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được chi tiết sản phẩm.");
    } finally {
      setLoading(false);
    }
  }

  // Open Delete Confirmation Modal (no window.confirm!)
  function handleDeleteClick(product: Product) {
    setDeletingProduct(product);
  }

  // Confirm Delete in Modal
  async function handleConfirmDelete() {
    if (!deletingProduct) return;
    setIsDeleting(true);
    setError("");
    setNotice("");

    try {
      await deleteAdminProduct(deletingProduct._id);
      setNotice(`Đã xóa vĩnh viễn sản phẩm “${deletingProduct.name}”.`);
      setDeletingProduct(null);
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không thể xóa sản phẩm.");
    } finally {
      setIsDeleting(false);
    }
  }

  // Handle Cancel from Form
  function handleCancelForm() {
    if (initialMode === "create") {
      router.push("/admin/products");
    } else {
      setViewMode("list");
      setEditingProduct(null);
    }
  }

  // Handle Save Callback
  function handleSaveSuccess(msg: string) {
    setNotice(msg);
    setError("");
    if (initialMode === "create") {
      router.push("/admin/products");
    } else {
      setViewMode("list");
      void loadData();
    }
  }

  return (
    <div className="w-full">
      {/* WordPress Admin Notices */}
      {error && (
        <div className="mb-4 border-l-4 border-[#d63638] bg-white px-4 py-3 text-[13px] text-[#3c434a] shadow-xs flex items-center justify-between">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError("")}
            className="text-xs text-[#8c8f94] hover:text-[#1d2327] cursor-pointer"
          >
            ×
          </button>
        </div>
      )}
      {notice && (
        <div className="mb-4 border-l-4 border-[#00a32a] bg-white px-4 py-3 text-[13px] text-[#3c434a] shadow-xs flex items-center justify-between">
          <p>{notice}</p>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="text-xs text-[#8c8f94] hover:text-[#1d2327] cursor-pointer"
          >
            ×
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={Boolean(deletingProduct)}
        productName={deletingProduct?.name || ""}
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          if (!isDeleting) setDeletingProduct(null);
        }}
      />

      {/* View Switcher */}
      {viewMode === "list" ? (
        <ProductListTable
          products={products}
          categories={categories}
          loading={loading}
          searchKeyword={searchKeyword}
          selectedCategoryId={selectedCategoryFilter}
          onSearchChange={setSearchKeyword}
          onCategoryFilterChange={setSelectedCategoryFilter}
          onAddNew={handleAddNew}
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
        />
      ) : (
        <ProductForm
          initialData={initialFormData}
          editingId={editingProduct?._id}
          categories={categories}
          createdAt={editingProduct?.createdAt}
          updatedAt={editingProduct?.updatedAt}
          onCancel={handleCancelForm}
          onSaveSuccess={handleSaveSuccess}
          saveAction={async (payload) => {
            if (viewMode === "edit" && editingProduct?._id) {
              return updateAdminProduct(editingProduct._id, payload);
            }
            return createAdminProduct(payload);
          }}
        />
      )}
    </div>
  );
}
