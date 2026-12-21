export type ReviewReply = { content: string; at: string; by?: string };

export type Review = {
  _id: string;
  productId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  content?: string;
  images: string[];
  status: "visible" | "hidden";
  reply?: ReviewReply;
  createdAt: string;
  updatedAt?: string;
};

export type ReviewSummary = { average: number; total: number; counts: Record<string, number> };

export type ReviewPage = { data: Review[]; total: number; page: number; limit: number; summary: ReviewSummary };

export type ReviewEligibility = { canReview: boolean; review: Review | null };

export type ReviewFilter = { rating: number; withImages: boolean; page: number };

export type ReviewInput = { productId: string; rating: number; content?: string; images?: string[] };
