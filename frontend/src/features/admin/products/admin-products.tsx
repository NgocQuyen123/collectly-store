"use client";

import { AdminAlert } from "../components/admin-alert";
import { DeleteConfirmModal } from "./components/delete-confirm-modal";
import { ProductForm } from "./components/product-form";
import { ProductListTable } from "./components/product-list-table";
import { useAdminProducts } from "./hooks/useAdminProducts";

interface AdminProductsProps {
  initialMode?: "list" | "create";
}

/** Màn quản trị sản phẩm: chuyển giữa danh sách và form, state nằm trong `useAdminProducts`. */
export function AdminProducts({ initialMode = "list" }: AdminProductsProps) {
  const state = useAdminProducts(initialMode);

  return (
    <div className="w-full">
      {state.error && <AdminAlert onDismiss={state.dismissError}>{state.error}</AdminAlert>}
      {state.notice && (
        <AdminAlert tone="success" onDismiss={state.dismissNotice}>
          {state.notice}
        </AdminAlert>
      )}

      <DeleteConfirmModal
        isOpen={Boolean(state.deletingProduct)}
        productName={state.deletingProduct?.name || ""}
        loading={state.isDeleting}
        onConfirm={state.confirmDelete}
        onCancel={state.cancelDelete}
      />

      {state.viewMode === "list" ? (
        <ProductListTable
          products={state.products}
          categories={state.categories}
          loading={state.loading}
          searchKeyword={state.searchKeyword}
          selectedCategoryId={state.categoryFilter}
          onSearchChange={state.setSearchKeyword}
          onCategoryFilterChange={state.setCategoryFilter}
          onAddNew={state.startCreate}
          onEdit={state.startEdit}
          onDelete={state.requestDelete}
        />
      ) : (
        <ProductForm
          initialData={state.initialFormData}
          editingId={state.editingProduct?._id}
          categories={state.categories}
          brands={state.brands}
          createdAt={state.editingProduct?.createdAt}
          updatedAt={state.editingProduct?.updatedAt}
          onCancel={state.cancelForm}
          onSaveSuccess={state.handleSaveSuccess}
          saveAction={state.save}
        />
      )}
    </div>
  );
}
