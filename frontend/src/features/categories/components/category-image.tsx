"use client";

import { useState } from "react";
import { Img } from "@/components/ui/img";

/** Ảnh danh mục; lỗi tải ảnh thì hiện chữ cái đầu. */
export function CategoryImage({ image, name }: { image?: string; name: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="category-chip-media">
      {image && !failed ? (
        <Img src={image} alt="" width={96} height={72} onError={() => setFailed(true)} />
      ) : (
        <span className="category-chip-fallback" aria-hidden="true">
          {name.trim().charAt(0).toLocaleUpperCase("vi-VN") || "?"}
        </span>
      )}
    </span>
  );
}
