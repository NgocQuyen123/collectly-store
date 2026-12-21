import type { Review } from "@/features/reviews/types";
import { api } from "@/lib/api";
import { toQuery } from "../hooks/useAdminList";

export type AdminReview = Omit<Review, "productId"> & { productId: { _id: string; name: string; slug: string } | string | null };

export type AdminReviewPage = { data: AdminReview[]; total: number; page: number; limit: number };

export const getAdminReviews = (filters: { status: string; rating: string; replied: string; categoryId: string }, page: number) =>
  api<AdminReviewPage>(`/admin/reviews?${toQuery({ ...filters, page })}`);

export const setReviewHidden = (id: string, hidden: boolean) =>
  api<Review>(`/admin/reviews/${id}/visibility`, { method: "PATCH", body: JSON.stringify({ hidden }) });

export const replyReview = (id: string, content: string) =>
  api<Review>(`/admin/reviews/${id}/reply`, { method: "PATCH", body: JSON.stringify({ content }) });
