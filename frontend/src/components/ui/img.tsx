"use client";

import type { ImgHTMLAttributes, SyntheticEvent } from "react";

/**
 * Ảnh từ Cloudinary / URL ngoài. Dùng <img> thường để không phải khai báo domain cho next/image;
 * luôn lazy-load. Gom về một chỗ để chỉ tắt rule lint ở đây.
 * Ảnh hỏng (link chết) thì ẩn đi, giữ nguyên chỗ trống, không hiện biểu tượng ảnh lỗi của trình duyệt.
 */
export function Img({ alt = "", loading = "lazy", onError, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  if (!props.src) return null;
  const hideBroken = (event: SyntheticEvent<HTMLImageElement, Event>) => {
    event.currentTarget.style.visibility = "hidden";
    onError?.(event);
  };
  // eslint-disable-next-line @next/next/no-img-element
  return <img alt={alt} loading={loading} decoding="async" onError={hideBroken} {...props} />;
}
