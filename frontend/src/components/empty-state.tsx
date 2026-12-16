import Link from "next/link";

type EmptyStateProps = {
  icon: string;
  title: string;
  description: string;
  action?: { label: string; href: string };
};

/** Khối "chưa có dữ liệu" của trang khách. */
export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span aria-hidden="true">{icon}</span>
      <h2>{title}</h2>
      <p>{description}</p>
      {action && (
        <Link className="button button-primary" href={action.href}>
          {action.label}
        </Link>
      )}
    </div>
  );
}
