/** Chấm số đỏ cạnh mục menu; ẩn khi bằng 0. */
export function NavBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-label={`${count} việc cần xử lý`}
      className="ml-auto min-w-5 rounded-full bg-[#d63638] px-1.5 text-center text-[11px] font-semibold leading-5 text-white"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
