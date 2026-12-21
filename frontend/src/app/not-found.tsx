import { EmptyState } from "@/components/empty-state";

export default function NotFound() {
  return (
    <main className="page-narrow section">
      <EmptyState
        icon="?"
        title="Không tìm thấy trang"
        description="Trang bạn tìm có thể đã bị xoá hoặc đường dẫn không đúng."
        action={{ label: "Về trang chủ", href: "/" }}
      />
    </main>
  );
}
