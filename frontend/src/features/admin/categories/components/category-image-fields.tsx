import type { RefObject } from "react";
import { LibraryPickButton } from "../../media/components/library-pick-button";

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
          className="mt-2 block w-full text-[13px] font-normal file:mr-2 file:cursor-pointer file:rounded-[2px] file:border file:border-solid file:border-[#2271b1] file:bg-white file:px-2.5 file:py-1 file:text-[12px] file:font-medium file:text-[#2271b1] hover:file:bg-[#f0f6fc]"
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => onSelectFile(event.target.files?.[0] ?? null)}
        />
      </label>
      <p className="text-xs text-[#646970]">JPEG, PNG hoặc WebP, tối đa 5 MB. File đã chọn được ưu tiên khi lưu.</p>
      <LibraryPickButton
        onSelect={(url) => {
          onClearFile();
          onUrlChange(url);
        }}
      />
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
