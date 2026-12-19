"use client";

import { useState } from "react";
import { useAdminAction } from "../../hooks/useAdminAction";
import { useAdminList } from "../../hooks/useAdminList";
import { useConfirm } from "../../hooks/useConfirm";
import {
  bulkDeleteProducts,
  bulkUpdateProducts,
  deleteAdminProduct,
  duplicateProduct,
  exportProducts,
  getAdminProductPage,
  importProducts,
} from "../api";
import type {
  AdminProductFilters,
  AdminProductRow,
  BulkDeleteResult,
  BulkProductAction,
  ProductImportResult,
} from "../types";

const INITIAL: AdminProductFilters = { search: "", tab: "", categoryId: "", brandId: "", featured: "", sort: "newest" };

const BULK_DONE: Record<BulkProductAction, string> = {
  show: "Đã mở bán",
  hide: "Đã ẩn",
  feature: "Đã gắn nổi bật cho",
  unfeature: "Đã bỏ nổi bật cho",
  category: "Đã chuyển danh mục cho",
  price: "Đã đổi giá",
};

const DELETE_NOTE =
  "Sản phẩm chưa có đơn hàng bị xoá vĩnh viễn; sản phẩm đã có đơn hàng được chuyển sang ẩn để giữ lịch sử.";

function deleteSummary(result: BulkDeleteResult) {
  const reasons = [...new Set(result.failed.map((item) => item.message))];
  return (
    [
      result.deleted ? `Đã xoá ${result.deleted} sản phẩm.` : "",
      result.hidden ? `${result.hidden} sản phẩm đã có đơn hàng nên được chuyển sang ẩn.` : "",
      reasons.length ? `${result.failed.length} sản phẩm lỗi: ${reasons.join("; ")}` : "",
    ]
      .filter(Boolean)
      .join(" ") || "Không có sản phẩm nào bị xoá."
  );
}

/**
 * Danh sách sản phẩm admin: lọc/tab/phân trang phía server, chọn nhiều, thao tác hàng loạt, nhân bản, Excel.
 * `version` đổi (sau khi lưu form) → tải lại, giữ nguyên bộ lọc và trang.
 */
export function useProductList(version: number) {
  const list = useAdminList(`admin-products#${version}`, INITIAL, getAdminProductPage);
  const [selected, setSelected] = useState<string[]>([]);
  const [importResult, setImportResult] = useState<ProductImportResult | null>(null);
  const action = useAdminAction();
  const { confirm, dialog } = useConfirm();
  const rows = list.data?.data ?? [];
  const ids = rows.map((row) => row._id);

  function refresh(clearSelection: boolean) {
    if (clearSelection) setSelected([]);
    list.reload();
  }

  return {
    ...list,
    rows,
    action,
    dialog,
    selected,
    importResult,
    closeImportResult: () => setImportResult(null),
    /** Đổi bộ lọc → về trang 1 và bỏ chọn (các dòng đã chọn có thể không còn hiện). */
    setFilter(patch: Partial<AdminProductFilters>) {
      list.setFilter(patch);
      setSelected([]);
    },
    toggle: (id: string) =>
      setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id])),
    toggleAll: () =>
      setSelected((current) =>
        ids.every((id) => current.includes(id))
          ? current.filter((id) => !ids.includes(id))
          : [...new Set([...current, ...ids])],
      ),
    clearSelection: () => setSelected([]),

    async bulk(kind: BulkProductAction, extra: { categoryId?: string; percent?: number } = {}) {
      const result = await action.run(
        () => bulkUpdateProducts({ ids: selected, action: kind, ...extra }),
        (value) => `${BULK_DONE[kind]} ${value.updated}/${selected.length} sản phẩm.`,
      );
      if (result) refresh(true);
      return Boolean(result);
    },

    async deleteSelected() {
      const ok = await confirm({
        title: `Xoá ${selected.length} sản phẩm`,
        message: DELETE_NOTE,
        confirmLabel: "Xoá",
        danger: true,
      });
      if (!ok) return;
      const result = await action.run(() => bulkDeleteProducts(selected), deleteSummary);
      if (result) refresh(true);
    },

    async deleteOne(row: AdminProductRow) {
      const ok = await confirm({
        title: `Xoá “${row.name}”?`,
        message: DELETE_NOTE,
        confirmLabel: "Xoá sản phẩm",
        danger: true,
      });
      if (!ok) return;
      const result = await action.run(
        () => deleteAdminProduct(row._id),
        (value) =>
          value.hidden
            ? (value.message ?? `“${row.name}” đã có đơn hàng nên được chuyển sang ẩn.`)
            : `Đã xoá vĩnh viễn “${row.name}”.`,
      );
      if (result) {
        setSelected((current) => current.filter((id) => id !== row._id));
        list.reload();
      }
    },

    /** Trả id bản sao để mở form sửa ngay. */
    async duplicate(row: AdminProductRow) {
      const copy = await action.run(
        () => duplicateProduct(row._id),
        (value) => `Đã tạo “${value.name}” (đang ẩn, tồn kho 0). Sửa SKU, ảnh, giá rồi bật "Đang bán".`,
      );
      if (copy) list.reload();
      return copy?._id;
    },

    exportFile: () => action.run(() => exportProducts(list.filters), "Đã tải file Excel sản phẩm."),

    async importFile(file: File) {
      const result = await action.run(() => importProducts(file));
      if (result) {
        setImportResult(result);
        list.reload();
      }
    },
  };
}

export type ProductListState = ReturnType<typeof useProductList>;
