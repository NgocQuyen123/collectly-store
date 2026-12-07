"use client";

import { useState } from "react";

/** Quản lý các id đang được tích chọn trong bảng (chọn lẻ / chọn hết phần đang hiển thị). */
export function useAccountSelection(selectableIds: string[]) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const allVisibleSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

  return {
    selectedIds,
    allVisibleSelected,
    toggle(id: string) {
      setSelectedIds((current) =>
        current.includes(id) ? current.filter((selectedId) => selectedId !== id) : [...current, id],
      );
    },
    toggleVisible(checked: boolean) {
      setSelectedIds((current) =>
        checked
          ? Array.from(new Set([...current, ...selectableIds]))
          : current.filter((id) => !selectableIds.includes(id)),
      );
    },
    clear: () => setSelectedIds([]),
  };
}
