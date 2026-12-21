"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/features/categories/types";
import { useConfirm } from "../../hooks/useConfirm";
import { deleteAdminCategory, getAdminCategories } from "../api";

const errorMessage = (cause: unknown, fallback: string) => (cause instanceof Error ? cause.message : fallback);

/** Danh sách danh mục admin: tải, xóa, mở form sửa, thông báo. */
export function useAdminCategories(shouldLoad: boolean) {
  const { confirm, dialog } = useConfirm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadToken, setReloadToken] = useState(0);
  const [loadedToken, setLoadedToken] = useState<number | null>(null);
  const loading = loadedToken !== reloadToken;

  useEffect(() => {
    if (!shouldLoad) return;
    let active = true;
    getAdminCategories()
      .then((data) => {
        if (active) setCategories(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(errorMessage(cause, "Không tải được danh mục."));
      })
      .finally(() => {
        if (active) setLoadedToken(reloadToken);
      });
    return () => {
      active = false;
    };
  }, [shouldLoad, reloadToken]);

  function resetMessages() {
    setError("");
    setNotice("");
  }

  async function remove(category: Category) {
    const ok = await confirm({
      title: "Xóa danh mục",
      message: `Xóa danh mục “${category.name}”?`,
      confirmLabel: "Xóa",
      danger: true,
    });
    if (!ok) return;
    setDeletingId(category._id);
    resetMessages();
    try {
      const result = await deleteAdminCategory(category._id);
      if (result.deleted) {
        setCategories((items) => items.filter((item) => item._id !== category._id));
        setNotice("Đã xóa danh mục.");
      } else {
        setError(result.message ?? "Không thể xóa danh mục.");
      }
    } catch (cause) {
      setError(errorMessage(cause, "Không thể xóa danh mục."));
    } finally {
      setDeletingId("");
    }
  }

  return {
    dialog,
    categories,
    loading,
    error,
    notice,
    deletingId,
    editingCategory,
    startEdit(category: Category) {
      resetMessages();
      setEditingCategory(category);
    },
    closeEditor: () => setEditingCategory(null),
    /** Sau khi lưu: đóng form, hiện thông báo và tải lại danh sách. */
    handleSaved(message: string) {
      setEditingCategory(null);
      setNotice(message);
      setReloadToken((token) => token + 1);
    },
    remove,
  };
}
