import { Stars } from "@/components/ui/stars";
import type { ReviewSummary as Summary } from "../types";

/** Điểm trung bình + phân bố số sao; bấm một dòng để lọc. */
export function ReviewSummary({ summary, onPick }: { summary: Summary; onPick: (rating: number) => void }) {
  return (
    <div className="stack">
      <div className="rating-big">{summary.average.toFixed(1)}</div>
      <Stars value={summary.average} size={18} />
      <p className="muted small">{summary.total} đánh giá</p>
      <div className="rating-bars">
        {[5, 4, 3, 2, 1].map((star) => {
          const count = summary.counts[String(star)] ?? 0;
          const percent = summary.total ? (count / summary.total) * 100 : 0;
          return (
            <button key={star} type="button" className="rating-bar" onClick={() => onPick(star)}>
              <span>{star}★</span>
              <span className="rating-bar-track">
                <span style={{ width: `${percent}%` }} />
              </span>
              <span>{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
