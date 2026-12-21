"use client";

import { useState } from "react";
import { MediaPickerModal } from "./media-picker-modal";

type Props = { label?: string; className?: string; onSelect: (url: string) => void };

const defaultClassName =
  "inline-flex cursor-pointer items-center rounded-[2px] border border-[#2271b1] bg-white px-2.5 py-1 text-[12px] font-medium text-[#2271b1] hover:bg-[#f0f6fc]";

/** Nút "Chọn từ thư viện": mở hộp chọn ảnh có sẵn trên Cloudinary, trả về URL ảnh đã chọn. */
export function LibraryPickButton({ label = "Chọn từ thư viện…", className = defaultClassName, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        {label}
      </button>
      {open && (
        <MediaPickerModal
          onClose={() => setOpen(false)}
          onSelect={(url) => {
            setOpen(false);
            onSelect(url);
          }}
        />
      )}
    </>
  );
}
