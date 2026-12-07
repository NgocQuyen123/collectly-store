"use client";

import { useState } from "react";
import { isInGroup, type AdminNavGroup } from "../admin-navigation";

type MenuState = Record<string, { pathname: string; open: boolean }>;

/**
 * Trạng thái mở/đóng của các nhóm menu. Người dùng bấm thì giữ lựa chọn đó cho trang hiện tại;
 * khi đổi trang, nhóm tự mở nếu trang mới thuộc nhóm.
 */
export function useSubmenus(pathname: string) {
  const [state, setState] = useState<MenuState>({});

  const isOpen = (group: AdminNavGroup) => {
    const saved = state[group.key];
    return saved && saved.pathname === pathname ? saved.open : isInGroup(group, pathname);
  };

  const toggle = (group: AdminNavGroup) =>
    setState((current) => ({ ...current, [group.key]: { pathname, open: !isOpen(group) } }));

  return { isOpen, toggle };
}
