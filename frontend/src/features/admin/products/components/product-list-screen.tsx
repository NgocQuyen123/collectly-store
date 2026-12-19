"use client";

import type { Category } from "@/features/categories/types";
import type { Brand } from "@/features/products/types";
import { AdminAlert } from "../../components/admin-alert";
import { AdminPageHeader } from "../../components/admin-page-header";
import { adminPrimaryButtonClassName, adminSecondaryButtonClassName } from "../../components/form-styles";
import { Pagination } from "../../components/pagination";
import { StatusTabs } from "../../components/status-tabs";
import { PRODUCTS_PAGE_SIZE } from "../api";
import { useProductList } from "../hooks/useProductList";
import type { ProductTab } from "../types";
import { ProductBulkBar } from "./product-bulk-bar";
import { ProductImportButton, ProductImportResultModal } from "./product-import";
import { ProductListTable } from "./product-list-table";
import { ProductListToolbar } from "./product-list-toolbar";

type ProductListScreenProps = {
  /** Đổi sau mỗi lần lưu form → tải lại danh sách. */
  version: number;
  categories: Category[];
  brands: Brand[];
  /** Đang tải chi tiết sản phẩm để mở form sửa. */
  opening: boolean;
  onCreate: () => void;
  onEdit: (id: string) => void;
};

/** Màn danh sách sản phẩm: tab trạng thái/tồn kho, lọc, chọn nhiều + thao tác hàng loạt, nhân bản, Excel. */
export function ProductListScreen({ version, categories, brands, opening, onCreate, onEdit }: ProductListScreenProps) {
  const list = useProductList(version);
  const page = list.data;
  const counts = page?.counts;
  const tabs = [
    { value: "", label: "Tất cả", count: counts?.all },
    { value: "active", label: "Đang bán", count: counts?.active },
    { value: "hidden", label: "Đang ẩn", count: counts?.hidden },
    { value: "out", label: "Hết hàng", count: counts?.out },
    { value: "low", label: page ? `Sắp hết (≤ ${page.threshold})` : "Sắp hết", count: counts?.low },
  ];

  return (
    <>
      {list.dialog}
      <AdminPageHeader
        title="Sản phẩm"
        description="Chọn nhiều dòng để mở bán / ẩn, đổi giá, đổi danh mục hoặc xoá hàng loạt. Xuất Excel để sửa giá, tồn kho rồi nhập lại."
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={adminSecondaryButtonClassName}
              disabled={list.action.busy}
              onClick={() => void list.exportFile()}
            >
              Xuất Excel
            </button>
            <ProductImportButton busy={list.action.busy} onImport={(file) => void list.importFile(file)} />
            <button type="button" className={adminPrimaryButtonClassName} onClick={onCreate}>
              Thêm sản phẩm
            </button>
          </div>
        }
      />
      {list.error && <AdminAlert>{list.error}</AdminAlert>}
      {list.action.notice && (
        <AdminAlert tone={list.action.notice.tone} onDismiss={list.action.clear}>
          {list.action.notice.text}
        </AdminAlert>
      )}
      <StatusTabs tabs={tabs} value={list.filters.tab} onChange={(tab) => list.setFilter({ tab: tab as ProductTab })} />
      <ProductListToolbar filters={list.filters} categories={categories} brands={brands} onChange={list.setFilter} />
      {list.selected.length > 0 && (
        <ProductBulkBar
          count={list.selected.length}
          busy={list.action.busy}
          categories={categories}
          onAction={list.bulk}
          onDelete={() => void list.deleteSelected()}
          onClear={list.clearSelection}
        />
      )}
      <ProductListTable
        rows={list.rows}
        loading={list.loading || opening}
        busy={list.action.busy}
        selected={list.selected}
        onToggle={list.toggle}
        onToggleAll={list.toggleAll}
        onEdit={onEdit}
        onDuplicate={(row) =>
          void list.duplicate(row).then((copyId) => {
            if (copyId) onEdit(copyId);
          })
        }
        onDelete={(row) => void list.deleteOne(row)}
        footer={
          <Pagination
            page={list.page}
            pageSize={PRODUCTS_PAGE_SIZE}
            total={page?.total ?? 0}
            unit="sản phẩm"
            disabled={list.loading}
            onPageChange={list.setPage}
          />
        }
      />
      {list.importResult && <ProductImportResultModal result={list.importResult} onClose={list.closeImportResult} />}
    </>
  );
}
