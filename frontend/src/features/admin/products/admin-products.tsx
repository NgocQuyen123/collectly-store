"use client";

import { AdminAlert } from "../components/admin-alert";
import { ProductForm } from "./components/product-form";
import { ProductListScreen } from "./components/product-list-screen";
import { useAdminProducts } from "./hooks/useAdminProducts";

interface AdminProductsProps {
  initialMode?: "list" | "create";
}

/**
 * Màn quản trị sản phẩm: danh sách và form. Danh sách chỉ ẩn đi (không huỷ) khi mở form sửa
 * để giữ bộ lọc, trang, các dòng đã chọn; trang /new không tải danh sách.
 */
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

      {initialMode === "list" && (
        <div hidden={state.viewMode !== "list"}>
          <ProductListScreen
            version={state.version}
            categories={state.categories}
            brands={state.brands}
            opening={state.opening}
            onCreate={state.startCreate}
            onEdit={(id) => void state.startEdit(id)}
          />
        </div>
      )}

      {state.viewMode !== "list" && (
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
