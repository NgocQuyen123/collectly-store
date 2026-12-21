"use client";

import { useState } from "react";
import type { Product } from "@/features/products/types";
import type { ProductShelf } from "@/features/store/types";
import { errorText } from "@/lib/api";
import { createStoreShelf, updateStoreShelf } from "../api";
import {
  countProducts,
  formToShelfInput,
  fromProduct,
  MAX_SHELF_PRODUCTS,
  moveItem,
  placeItem,
  productItem,
  shelfToForm,
  validateShelf,
  type ShelfForm,
  type ShelfItem,
} from "../store-shelf-model";

/** State form tạo/sửa kệ: thông tin kệ + nội dung kệ (sản phẩm và thẻ quảng bá theo thứ tự hiển thị). */
export function useStoreShelfForm(shelf: ProductShelf | null, onSaved: (message: string) => void) {
  const [form, setForm] = useState<ShelfForm>(() => shelfToForm(shelf));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const patch = (change: Partial<ShelfForm>) => setForm((current) => ({ ...current, ...change }));
  const setItems = (update: (items: ShelfItem[]) => ShelfItem[]) =>
    setForm((current) => ({ ...current, items: update(current.items) }));

  function addProduct(product: Product) {
    setItems((items) => {
      if (items.some((item) => item.kind === "product" && item.product._id === product._id)) return items;
      if (countProducts(items) >= MAX_SHELF_PRODUCTS) return items;
      return [...items, productItem(fromProduct(product))];
    });
  }

  const removeItem = (key: string) => setItems((items) => items.filter((item) => item.key !== key));
  const moveItemAt = (index: number, delta: -1 | 1) => setItems((items) => moveItem(items, index, delta));
  /** Thêm hoặc cập nhật thẻ quảng bá ở vị trí `position` (từ 0). */
  const placeCard = (item: ShelfItem, position: number) => setItems((items) => placeItem(items, item, position));

  async function submit() {
    const problem = validateShelf(form);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    try {
      const input = formToShelfInput(form);
      if (shelf?._id) await updateStoreShelf(shelf._id, input);
      else await createStoreShelf(input);
      onSaved(shelf?._id ? "Đã cập nhật kệ sản phẩm." : "Đã thêm kệ sản phẩm.");
    } catch (cause) {
      setError(errorText(cause, "Không thể lưu kệ sản phẩm."));
    } finally {
      setBusy(false);
    }
  }

  return { form, patch, addProduct, removeItem, moveItemAt, placeCard, submit, busy, error };
}
