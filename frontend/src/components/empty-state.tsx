/** Khối "chưa có dữ liệu" của trang khách (class `empty-state` trong globals.css). */
export function EmptyState({ icon, title, description }: { icon: string; title: string; description: string }) {
  return (
    <div className="empty-state">
      <span>{icon}</span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}
