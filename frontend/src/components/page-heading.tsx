/** Tiêu đề trang khách: eyebrow + tiêu đề lớn, mô tả ngắn bên phải. */
export function PageHeading({ eyebrow, title, description }: { eyebrow?: string; title: string; description?: string }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
      </div>
      {description && <p>{description}</p>}
    </div>
  );
}
