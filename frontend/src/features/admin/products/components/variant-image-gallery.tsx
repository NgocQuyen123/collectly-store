import type { ChangeEvent } from "react";
import { LibraryPickButton } from "../../media/components/library-pick-button";
import { createLocalId, revokeLocalImages } from "../product-form-model";
import type { ImageItem } from "../types";
import { createLocalImages, removeAt } from "../variant-utils";
import { variantSectionTitleClassName } from "./variant-styles";

type VariantImageGalleryProps = {
  images: ImageItem[];
  /** Alt mặc định cho ảnh mới chọn, ví dụ "iPhone 17 - Titan Sa Mạc". */
  defaultAlt: string;
  onChange: (images: ImageItem[]) => void;
};

/** Thư viện ảnh của một màu: chọn nhiều ảnh, xóa, sửa alt. */
export function VariantImageGallery({ images, defaultAlt, onChange }: VariantImageGalleryProps) {
  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    onChange([...images, ...createLocalImages(files, defaultAlt)]);
    event.target.value = "";
  }

  function handleRemove(index: number) {
    revokeLocalImages([images[index]]);
    onChange(removeAt(images, index));
  }

  return (
    <div className="space-y-2.5 border-t border-[#f0f0f1] pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={variantSectionTitleClassName}>
          Ảnh của màu này <span className="text-[#d63638]">* (tối thiểu 1 ảnh)</span>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-[2px] border border-[#2271b1] bg-white px-2.5 py-1 text-[12px] font-medium text-[#2271b1] hover:bg-[#f0f6fc]">
          <span>Tải ảnh từ máy…</span>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            onChange={handleSelect}
            className="hidden"
          />
        </label>
        <LibraryPickButton onSelect={(url) => onChange([...images, { id: createLocalId(), url, alt: defaultAlt }])} />
      </div>

      {images.length === 0 ? (
        <div className="rounded-[2px] border border-dashed border-[#c3c4c7] p-4 text-center text-[12px] text-[#50575e]">
          Chưa có ảnh nào cho phiên bản màu này. Bấm &quot;Tải ảnh từ máy…&quot; hoặc &quot;Chọn từ thư viện…&quot;.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {images.map((image, index) => (
            <ImageTile
              key={image.id}
              image={image}
              onRemove={() => handleRemove(index)}
              onAltChange={(alt) => onChange(images.map((item, i) => (i === index ? { ...item, alt } : item)))}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ImageTile({
  image,
  onRemove,
  onAltChange,
}: {
  image: ImageItem;
  onRemove: () => void;
  onAltChange: (alt: string) => void;
}) {
  return (
    <div className="group relative space-y-1.5 rounded-[2px] border border-[#dcdcde] bg-[#fbfbfb] p-1.5">
      <div className="relative aspect-square w-full overflow-hidden rounded-[2px] bg-[#e5e5e7]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.url} alt={image.alt || "Thumbnail"} className="size-full object-cover" />
        <button
          type="button"
          onClick={onRemove}
          className="absolute right-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full bg-[#1d1d1d]/80 text-xs text-white transition-colors hover:bg-[#d63638]"
          title="Xóa ảnh này"
        >
          ×
        </button>
        <span
          className={`absolute bottom-1 left-1 rounded px-1 py-0.5 text-[9px] font-medium text-white ${
            image.file ? "bg-[#2271b1]" : "bg-[#00a32a]"
          }`}
        >
          {image.file ? "Chưa lưu" : "Cloudinary"}
        </span>
      </div>
      <input
        type="text"
        value={image.alt ?? ""}
        onChange={(event) => onAltChange(event.target.value)}
        placeholder="Mô tả alt..."
        className="h-6 w-full rounded-[2px] border border-[#dcdcde] px-1.5 text-[11px] outline-none focus:border-[#2271b1]"
        title="Chữ mô tả ảnh (Alt)"
      />
    </div>
  );
}
