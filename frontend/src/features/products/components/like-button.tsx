"use client";

import { HeartIcon } from "@/components/ui/icons";
import { useLikedProducts } from "../hooks/useLikedProducts";

/** Nút trái tim thêm/bỏ sản phẩm khỏi danh sách yêu thích. */
export function LikeButton({ productId, className = "icon-button" }: { productId: string; className?: string }) {
  const { isLiked, toggle } = useLikedProducts();
  const liked = isLiked(productId);
  return (
    <button
      type="button"
      className={className}
      aria-pressed={liked}
      aria-label={liked ? "Bỏ khỏi danh sách yêu thích" : "Thêm vào danh sách yêu thích"}
      title={liked ? "Bỏ yêu thích" : "Yêu thích"}
      onClick={() => void toggle(productId)}
    >
      <HeartIcon filled={liked} width={20} height={20} style={liked ? { color: "#e30000" } : undefined} />
    </button>
  );
}
