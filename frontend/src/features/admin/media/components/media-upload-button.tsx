"use client";

import { useId, type ReactNode } from "react";

type Props = { disabled?: boolean; multiple?: boolean; onFiles: (files: File[]) => void; children: ReactNode };

/** Nút "Tải ảnh lên" (ô chọn file bị ẩn vì preflight Tailwind xoá kiểu nút chọn file mặc định). */
export function MediaUploadButton({ disabled, multiple = true, onFiles, children }: Props) {
  const id = useId();
  return (
    <>
      <input
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        multiple={multiple}
        disabled={disabled}
        className="hidden"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          if (files.length) onFiles(files);
          event.target.value = "";
        }}
      />
      <label
        htmlFor={id}
        aria-disabled={disabled}
        className={`inline-flex items-center rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-3 py-1.5 text-[13px] text-white hover:bg-[#135e96] ${
          disabled ? "cursor-wait opacity-60" : "cursor-pointer"
        }`}
      >
        {children}
      </label>
    </>
  );
}
