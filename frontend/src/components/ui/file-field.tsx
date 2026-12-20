"use client";

import { useRef } from "react";

type FileFieldProps = {
  label: string;
  /** Ghi chú định dạng / dung lượng, hiện dưới ô chọn. */
  hint?: string;
  accept: string;
  file?: File;
  buttonLabel?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  onChange: (file?: File) => void;
};

function sizeText(bytes: number) {
  return bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/** Ô chọn tệp cho trang khách: nút bấm rõ ràng, hiện tên + dung lượng tệp đã chọn, có nút xoá. */
export function FileField({
  label,
  hint,
  accept,
  file,
  buttonLabel = "Chọn tệp",
  required,
  disabled,
  error,
  onChange,
}: FileFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const clear = () => {
    if (inputRef.current) inputRef.current.value = "";
    onChange(undefined);
  };

  return (
    <div className="file-field">
      <span className="field-label">
        {label}
        {required && <span className="text-danger"> *</span>}
      </span>
      <div className="file-field-row">
        <label
          className={
            disabled
              ? "button button-outline button-small file-field-button disabled"
              : "button button-outline button-small file-field-button"
          }
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path
              d="M8 11V3m0 0L5 6m3-3 3 3M3 13h10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          {file ? "Chọn lại" : buttonLabel}
          <input
            ref={inputRef}
            type="file"
            className="file-field-input"
            accept={accept}
            disabled={disabled}
            onChange={(event) => onChange(event.target.files?.[0])}
          />
        </label>
        <span className={file ? "file-field-name" : "file-field-name empty"}>
          {file ? `${file.name} · ${sizeText(file.size)}` : "Chưa chọn tệp nào"}
        </span>
        {file && (
          <button type="button" className="text-link small" disabled={disabled} onClick={clear}>
            Xoá
          </button>
        )}
      </div>
      {hint && <span className="small muted">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </div>
  );
}
