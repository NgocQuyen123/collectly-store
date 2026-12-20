"use client";

import { useState, type ReactNode } from "react";
import { adminFieldClassName, adminSecondaryButtonClassName } from "./form-styles";

/** Thanh lọc trên bảng: các bộ lọc bên trái, ô tìm kiếm bên phải. */
export function AdminToolbar({
  filters,
  search,
  onSearch,
  placeholder = "Tìm kiếm…",
}: {
  filters?: ReactNode;
  search?: string;
  onSearch?: (value: string) => void;
  placeholder?: string;
}) {
  const [text, setText] = useState(search ?? "");
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">{filters}</div>
      {onSearch && (
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            onSearch(text.trim());
          }}
        >
          <input
            className={`${adminFieldClassName} w-56`}
            placeholder={placeholder}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <button type="submit" className={adminSecondaryButtonClassName}>
            Tìm
          </button>
          {(text || search) && (
            <button
              type="button"
              className="cursor-pointer text-[12px] text-[#2271b1] hover:text-[#0a4b78] hover:underline"
              onClick={() => {
                setText("");
                onSearch("");
              }}
            >
              Xoá tìm kiếm
            </button>
          )}
        </form>
      )}
    </div>
  );
}
