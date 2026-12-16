"use client";

import type { ChangeEvent } from "react";
import { LibraryPickButton } from "../../media/components/library-pick-button";
import { MetaBox } from "../../components/meta-box";
import { createLocalId } from "../product-form-model";
import type { ImageItem } from "../types";
import { createLocalImages } from "../variant-utils";

type CoverImageBoxProps = {
  image: ImageItem | null;
  productName: string;
  onChange: (image: ImageItem | null) => void;
};

/** Hộp "Ảnh bìa": ảnh riêng hiển thị ở thẻ sản phẩm trang Cửa Hàng (không lấy ảnh biến thể thay thế). */
export function CoverImageBox({ image, productName, onChange }: CoverImageBoxProps) {
  function handleSelect(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files?.length) onChange(createLocalImages(files, productName.trim() || "Ảnh bìa")[0]);
    event.target.value = "";
  }

  return (
    <MetaBox title="Ảnh bìa" bodyClassName="space-y-3 p-4 text-[13px]">
      {image ? (
        <div className="relative overflow-hidden rounded-[2px] border border-[#dcdcde] bg-[#f6f7f7]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.url} alt="Ảnh bìa" className="aspect-[4/5] w-full object-cover" />
          <span
            className={`absolute bottom-1.5 left-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-white ${
              image.file ? "bg-[#2271b1]" : "bg-[#00a32a]"
            }`}
          >
            {image.file ? "Chưa lưu" : "Cloudinary"}
          </span>
        </div>
      ) : (
        <div className="rounded-[2px] border border-dashed border-[#c3c4c7] p-4 text-center text-[12px] text-[#50575e]">
          Chưa có ảnh bìa. Thẻ sản phẩm ở trang Cửa Hàng sẽ là nền trắng, không có ảnh.
        </div>
      )}
      <div className="flex items-center justify-between gap-2">
        <label className="inline-flex cursor-pointer items-center rounded-[2px] border border-[#2271b1] bg-white px-2.5 py-1 text-[12px] font-medium text-[#2271b1] hover:bg-[#f0f6fc]">
          {image ? "Đổi ảnh bìa…" : "Chọn ảnh bìa…"}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleSelect} className="hidden" />
        </label>
        <LibraryPickButton
          label="Thư viện…"
          onSelect={(url) => onChange({ id: createLocalId(), url, alt: productName.trim() || "Ảnh bìa" })}
        />
        {image && (
          <button
            type="button"
            className="cursor-pointer text-[12px] text-[#b32d2e] hover:underline"
            onClick={() => onChange(null)}
          >
            Xoá ảnh bìa
          </button>
        )}
      </div>
      <p className="text-[11px] text-[#50575e]">
        Ảnh phủ kín thẻ ở trang Cửa Hàng: tỷ lệ 4:5 (vd 800×1000), chừa khoảng 1/3 phía trên nền sáng cho tên và giá.
        JPEG, PNG hoặc WebP, tối đa 5MB; tải lên khi bấm Lưu. Ảnh của từng màu vẫn dùng ở trang chi tiết.
      </p>
    </MetaBox>
  );
}
