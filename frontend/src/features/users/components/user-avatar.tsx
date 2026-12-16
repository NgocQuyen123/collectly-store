"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { Img } from "@/components/ui/img";

type UserAvatarProps = {
  name: string;
  src?: string;
  className: string;
  style?: CSSProperties;
  /** Hiện khi không có ảnh hoặc ảnh lỗi; mặc định là chữ cái đầu của tên. */
  fallback?: ReactNode;
};

/**
 * Ảnh đại diện; link chết (vd ảnh Google hết hạn) thì quay về chữ cái đầu thay vì để ô trống.
 * Ảnh Google từ chối khi có referrer nên tải với `no-referrer`.
 */
export function UserAvatar({ name, src, className, style, fallback }: UserAvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  if (src && failedSrc !== src)
    return (
      <Img
        className={className}
        src={src}
        alt=""
        style={style}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(src)}
      />
    );
  return (
    fallback ?? (
      <span className={className} style={style} aria-hidden="true">
        {name.trim().charAt(0).toUpperCase() || "?"}
      </span>
    )
  );
}
