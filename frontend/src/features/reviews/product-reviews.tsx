"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { useState } from "react";
import { ErrorMessage, InfoMessage, LoadingMessage } from "@/components/feedback";
import { Pager } from "@/components/ui/pager";
import { ReviewFormModal } from "./components/review-form-modal";
import { ReviewItem } from "./components/review-item";
import { ReviewSummary } from "./components/review-summary";
import { useProductReviews } from "./hooks/useProductReviews";

/** Khối đánh giá ở trang chi tiết sản phẩm (UC18). */
export function ProductReviews() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const { filter, setFilter, reviews, loggedIn, eligibility, refresh } = useProductReviews(id);
  const [writing, setWriting] = useState(false);
  const page = reviews.data;

  return (
    <section className="section" aria-labelledby="reviews-title">
      <div className="row-between">
        <h2 id="reviews-title" className="section-title">
          Đánh giá của khách hàng.
        </h2>
        {eligibility?.canReview && (
          <button type="button" className="button button-primary" onClick={() => setWriting(true)}>
            {eligibility.review ? "Sửa đánh giá của bạn" : "Viết đánh giá"}
          </button>
        )}
      </div>

      {!loggedIn && (
        <p className="muted small">
          <Link className="text-link" href={`/dang-nhap?next=${encodeURIComponent(pathname)}`}>
            Đăng nhập
          </Link>{" "}
          để đánh giá sản phẩm bạn đã mua.
        </p>
      )}
      {loggedIn && eligibility && !eligibility.canReview && (
        <p className="muted small">Bạn có thể đánh giá sau khi đơn hàng chứa sản phẩm này được giao thành công.</p>
      )}

      {reviews.error && <ErrorMessage>{reviews.error}</ErrorMessage>}
      {!page && !reviews.error && <LoadingMessage label="Đang tải đánh giá…" />}
      {page && (
        <div className="reviews">
          <ReviewSummary summary={page.summary} onPick={(rating) => setFilter({ rating })} />
          <div className="stack">
            <div className="chips">
              {[0, 5, 4, 3, 2, 1].map((star) => (
                <button
                  key={star}
                  type="button"
                  className={`chip${filter.rating === star ? " active" : ""}`}
                  onClick={() => setFilter({ rating: star })}
                >
                  {star ? `${star}★` : "Tất cả"}
                </button>
              ))}
              <button
                type="button"
                className={`chip${filter.withImages ? " active" : ""}`}
                onClick={() => setFilter({ withImages: !filter.withImages })}
              >
                Có hình ảnh
              </button>
            </div>
            {page.data.length === 0 && <InfoMessage>Chưa có đánh giá phù hợp.</InfoMessage>}
            {page.data.map((review) => (
              <ReviewItem key={review._id} review={review} />
            ))}
            <Pager page={filter.page} total={page.total} limit={page.limit} onChange={(next) => setFilter({ page: next })} />
          </div>
        </div>
      )}

      {writing && (
        <ReviewFormModal
          productId={id}
          existing={eligibility?.review ?? null}
          onClose={() => setWriting(false)}
          onSaved={() => {
            setWriting(false);
            refresh();
          }}
        />
      )}
    </section>
  );
}
