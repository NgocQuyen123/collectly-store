type PaginationProps = {
  page: number;
  pageSize: number;
  total: number;
  /** Tên đơn vị hiển thị, ví dụ "đơn hàng". */
  unit: string;
  disabled?: boolean;
  onPageChange: (page: number) => void;
};

const buttonClassName =
  "cursor-pointer rounded border border-[#2271b1] bg-white px-3 py-1.5 text-[#2271b1] transition-colors enabled:hover:border-[#2271b1] enabled:hover:bg-[#dcebf7] enabled:hover:text-[#0a4b78] enabled:active:bg-[#c5dcf0] disabled:cursor-not-allowed disabled:border-[#c3c4c7] disabled:text-[#8c8f94]";

/** Chân bảng: khoảng bản ghi đang xem và nút chuyển trang. */
export function Pagination({ page, pageSize, total, unit, disabled = false, onPageChange }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const range =
    total === 0
      ? `0 ${unit}`
      : `${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} trong ${total} ${unit}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#c3c4c7] bg-[#f6f7f7] px-4 py-3 text-[13px] text-[#50575e]">
      <span>{range}</span>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 1 || disabled}
          onClick={() => onPageChange(Math.max(1, page - 1))}
          className={buttonClassName}
        >
          ‹ Trước
        </button>
        <span>
          Trang {page}/{pages}
        </span>
        <button
          type="button"
          disabled={page >= pages || disabled}
          onClick={() => onPageChange(Math.min(pages, page + 1))}
          className={buttonClassName}
        >
          Sau ›
        </button>
      </div>
    </div>
  );
}
