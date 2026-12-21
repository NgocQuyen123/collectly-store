"use client";

import { useRef, useState } from "react";
import { Img } from "./img";

type ImagePickerProps = {
  images: string[];
  onChange: (images: string[]) => void;
  /** Tải 1 file lên, trả URL. */
  upload: (file: File) => Promise<string>;
  max?: number;
};

/** Chọn và tải nhiều ảnh (đánh giá, đổi trả, chat). */
export function ImagePicker({ images, onChange, upload, max = 5 }: ImagePickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setBusy(true);
    const next = [...images];
    try {
      for (const file of Array.from(files).slice(0, max - images.length)) {
        if (file.size > 5 * 1024 * 1024) throw new Error("Ảnh tối đa 5MB.");
        next.push(await upload(file));
      }
      onChange(next);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được ảnh.");
      onChange(next);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="stack" style={{ gap: 6 }}>
      <div className="thumb-list">
        {images.map((url) => (
          <div className="thumb-item" key={url}>
            <Img src={url} alt="" />
            <button type="button" aria-label="Xoá ảnh" onClick={() => onChange(images.filter((item) => item !== url))}>
              ✕
            </button>
          </div>
        ))}
        {images.length < max && (
          <label className="upload-tile" aria-label="Thêm ảnh">
            {busy ? "…" : "+"}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              disabled={busy}
              onChange={(event) => void handleFiles(event.target.files)}
            />
          </label>
        )}
      </div>
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
