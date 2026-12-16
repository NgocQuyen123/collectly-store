import { Img } from "@/components/ui/img";
import { Stars } from "@/components/ui/stars";
import { formatDate } from "@/lib/format";
import type { Review } from "../types";

export function ReviewItem({ review }: { review: Review }) {
  return (
    <article className="review-item">
      <div className="review-head">
        {review.userAvatar ? (
          <Img className="review-avatar" src={review.userAvatar} alt="" />
        ) : (
          <span className="review-avatar">{review.userName.charAt(0).toUpperCase()}</span>
        )}
        <div>
          <strong>{review.userName}</strong>
          <div className="row small muted">
            <Stars value={review.rating} />
            <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
          </div>
        </div>
      </div>
      {review.content && <p>{review.content}</p>}
      {review.images.length > 0 && (
        <div className="review-images">
          {review.images.map((url) => (
            <a key={url} href={url} target="_blank" rel="noreferrer">
              <Img src={url} alt="Ảnh đánh giá" />
            </a>
          ))}
        </div>
      )}
      {review.reply && (
        <div className="review-reply">
          <strong>Phản hồi từ Collectly</strong>
          <p>{review.reply.content}</p>
        </div>
      )}
    </article>
  );
}
