/**
 * Giao diện chờ cho `<Suspense>` bọc trang admin (trang dùng `useSearchParams`).
 * Không được để `fallback={null}`: static shell rỗng làm Next.js 16 báo "segment bị bỏ khỏi render"
 * và không kiểm tra được điều hướng tức thì.
 */
export function AdminPageLoading() {
  return (
    <p role="status" className="py-6 text-[13px] text-[#646970]">
      Đang tải…
    </p>
  );
}
