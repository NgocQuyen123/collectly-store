"use client";

import { useState } from "react";

/** Ảnh danh mục; lỗi tải ảnh thì hiện chữ cái đầu. */
export function CategoryImage({ image, name }: { image?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="collectly-category-visual">
      {image && !failed ? (
        // Dùng URL ngoài trực tiếp để không phải đổi cấu hình next/image dùng chung.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          width={160}
          height={160}
          loading="lazy"
          onError={() => setFailed(true)}
          className="collectly-category-image"
        />
      ) : (
        <span className="collectly-category-placeholder" aria-hidden="true">
          {name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "?"}
        </span>
      )}
    </span>
  );
}
