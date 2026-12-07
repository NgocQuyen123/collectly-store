"use client";

import { useEffect, useRef, useState } from "react";

/** Ảnh danh mục: URL đã có (nhập tay / Cloudinary) + file mới chọn kèm preview blob. */
export function useCategoryImage(initialUrl: string) {
  const [url, setUrl] = useState(initialUrl);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const previewRef = useRef("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  function selectFile(nextFile: File | null) {
    URL.revokeObjectURL(previewRef.current);
    previewRef.current = nextFile ? URL.createObjectURL(nextFile) : "";
    setPreview(previewRef.current);
    setFile(nextFile);
  }

  function clearFile() {
    selectFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return {
    url,
    setUrl,
    file,
    fileInputRef,
    selectFile,
    clearFile,
    /** Ảnh hiển thị ở hộp xem trước: ưu tiên file vừa chọn. */
    displayUrl: preview || url.trim(),
  };
}
