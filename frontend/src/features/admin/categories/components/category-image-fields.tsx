import type { RefObject } from "react";

type CategoryImageFieldsProps = {
  url: string;
  hasFile: boolean;
  fileInputRef: RefObject<HTMLInputElement | null>;
  inputClassName: string;
  labelClassName: string;
  onUrlChange: (url: string) => void;
  onSelectFile: (file: File | null) => void;
  onClearFile: () => void;
};

/** Chọn file ảnh hoặc dán URL ảnh danh mục. */
export function CategoryImageFields({
  url,
  hasFile,
  fileInputRef,
  inputClassName,
  labelClassName,
  onUrlChange,
  onSelectFile,
  onClearFile,
}: CategoryImageFieldsProps) {
  return (
    <>
      <label className={labelClassName}>
        Chọn file ảnh
        <input
          ref={fileInputRef}
          className="mt-2 block w-full text-[13px] font-normal"
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => onSelectFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <p className="text-xs text-[#646970]">JPEG, PNG hoặc WebP, tối đa 5 MB. File đã chọn được ưu tiên khi lưu.</p>
      {hasFile && (
        <button className="text-[13px] text-[#b32d2e] hover:underline" type="button" onClick={onClearFile}>
          Bỏ file đã chọn
        </button>
      )}
      <label className={labelClassName}>
        URL hình ảnh (tùy chọn)
        <input
          className={inputClassName}
          name="image"
          value={url}
          onChange={(event) => onUrlChange(event.target.value)}
          placeholder="https://res.cloudinary.com/…/image/upload/…"
        />
      </label>
    </>
  );
}
