"use client";

import type { ProductShelf } from "@/features/store/types";
import { useApiQuery } from "@/lib/use-api-query";
import { useAdminAction } from "../../hooks/useAdminAction";
import { deleteStoreShelf, getAdminStoreShelves, reorderShelves, setShelfVisibility } from "../api";
import { moveItem } from "../store-shelf-model";

/** Danh sách kệ trang Cửa Hàng và thao tác trên từng kệ: đổi thứ tự (↑↓), ẩn/hiện, xoá. */
export function useAdminStoreShelves() {
  const query = useApiQuery("admin-store-shelves", getAdminStoreShelves);
  const action = useAdminAction();
  const shelves = query.data ?? [];

  function move(index: number, delta: -1 | 1) {
    const next = moveItem(shelves, index, delta);
    if (next === shelves) return;
    query.setData(next);
    const ids = next.flatMap((shelf) => (shelf._id ? [shelf._id] : []));
    void action
      .run(() => reorderShelves(ids))
      .then((saved) => {
        if (saved) query.setData(saved);
        else query.reload();
      });
  }

  function toggle(shelf: ProductShelf) {
    if (!shelf._id) return;
    const id = shelf._id;
    void action
      .run(
        () => setShelfVisibility(id, !shelf.isActive),
        shelf.isActive ? `Đã ẩn “${shelf.title}”.` : `Đã hiện “${shelf.title}”.`,
      )
      .then(() => query.reload());
  }

  function remove(shelf: ProductShelf) {
    if (!shelf._id) return;
    const id = shelf._id;
    if (!window.confirm(`Xoá kệ “${shelf.title}”?`)) return;
    void action.run(() => deleteStoreShelf(id), "Đã xoá kệ sản phẩm.").then(() => query.reload());
  }

  return {
    shelves,
    loading: query.loading && !query.data,
    error: query.error,
    reload: query.reload,
    action,
    move,
    toggle,
    remove,
  };
}
