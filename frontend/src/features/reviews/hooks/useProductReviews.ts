"use client";

import { useState } from "react";
import { useApiQuery } from "@/lib/use-api-query";
import { useSession } from "@/lib/use-session";
import { getProductReviews, getReviewEligibility } from "../api";
import type { ReviewFilter } from "../types";

/** Danh sách đánh giá có lọc theo sao / có ảnh, và quyền viết đánh giá của người đang đăng nhập (UC18). */
export function useProductReviews(productId: string) {
  const user = useSession();
  const [filter, setFilterState] = useState<ReviewFilter>({ rating: 0, withImages: false, page: 1 });
  const reviews = useApiQuery(`reviews:${productId}:${JSON.stringify(filter)}`, () =>
    getProductReviews(productId, filter),
  );
  const eligibility = useApiQuery(user ? `eligibility:${productId}:${user.id}` : null, () =>
    getReviewEligibility(productId),
  );

  return {
    filter,
    setFilter: (patch: Partial<ReviewFilter>) => setFilterState((current) => ({ ...current, ...patch, page: patch.page ?? 1 })),
    reviews,
    loggedIn: !!user,
    eligibility: eligibility.data,
    refresh: () => {
      reviews.reload();
      eligibility.reload();
    },
  };
}
