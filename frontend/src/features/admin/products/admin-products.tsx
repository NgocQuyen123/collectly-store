"use client";

import { AdminAlert } from "../components/admin-alert";
import { adminSecondaryButtonClassName } from "../components/form-styles";
import { ProductForm } from "./components/product-form";
import { ProductListScreen } from "./components/product-list-screen";
import { useAdminProducts } from "./hooks/useAdminProducts";

interface AdminProductsProps {
  initialMode?: "list" | "create";
}

/**
 * Màn quản trị sản phẩm: danh sách và form. Danh sách chỉ ẩn đi (không huỷ) khi mở form sửa
 * để giữ bộ lọc, trang, các dòng đã chọn; trang /new không tải danh sách.
 * Sửa xong ở lại trang sửa: form dựng lại (key theo `updatedAt`) từ dữ liệu vừa lưu.
 */
export function AdminProducts({ initialMode = "list" }: AdminProductsProps) {
  const state = useAdminProducts(initialMode);

  return (
    <div className="w-full">
      {state.error && <AdminAlert>{state.error}</AdminAlert>}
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
            onCreate={state.startCreate}
            onEdit={state.startEdit}
          />
        </div>
      )}

      {state.viewMode === "edit" && !state.editingProduct && (
        <div className="space-y-3">
          <button type="button" className={adminSecondaryButtonClassName} onClick={state.cancelForm}>
            ← Quay lại danh sách
          </button>
          {state.loadingProduct && <p className="text-[13px] text-[#646970]">Đang tải sản phẩm…</p>}
        </div>
      )}

      {(state.viewMode === "create" || (state.viewMode === "edit" && state.editingProduct)) && (
        <ProductForm
          key={`${state.editingProduct?._id ?? "new"}:${state.editingProduct?.updatedAt ?? ""}`}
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
