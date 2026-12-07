/** Tiêu đề trang khách: eyebrow + h1 bên trái, mô tả ngắn bên phải. */
export function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
      </div>
      <p>{description}</p>
    </div>
  );
}
