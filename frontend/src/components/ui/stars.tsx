/** Hiển thị điểm sao (0–5, làm tròn nửa sao xuống). */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const full = Math.round(value);
  return (
    <span className="stars" style={{ fontSize: size }} aria-label={`${value.toFixed(1)} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span key={star} className={star <= full ? "" : "off"} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

/** Chọn số sao khi viết đánh giá. */
export function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <span className="star-input" role="radiogroup" aria-label="Số sao">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} sao`}
          className={star <= value ? "on" : ""}
          onClick={() => onChange(star)}
        >
          ★
        </button>
      ))}
    </span>
  );
}
