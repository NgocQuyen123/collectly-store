import { api } from "@/lib/api";
import type { Review, ReviewEligibility, ReviewFilter, ReviewInput, ReviewPage } from "./types";

export function getProductReviews(productId: string, filter: ReviewFilter) {
  const params = new URLSearchParams({ page: String(filter.page) });
  if (filter.rating) params.set("rating", String(filter.rating));
  if (filter.withImages) params.set("withImages", "true");
  return api<ReviewPage>(`/products/${productId}/reviews?${params.toString()}`);
}

export const getReviewEligibility = (productId: string) =>
  api<ReviewEligibility>(`/reviews/eligibility/${productId}`);

export const saveReview = (input: ReviewInput) =>
  api<Review>("/reviews", { method: "POST", body: JSON.stringify(input) });
