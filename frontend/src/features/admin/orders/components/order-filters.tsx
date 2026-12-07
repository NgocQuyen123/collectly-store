import { paymentFilters } from "../order-labels";

type OrderFiltersProps = {
  paymentStatus: string;
  total: number;
  searchInput: string;
  onPaymentStatusChange: (value: string) => void;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: () => void;
};

/** Thanh lọc trạng thái thanh toán + ô tìm kiếm. */
export function OrderFilters({
  paymentStatus,
  total,
  searchInput,
  onPaymentStatusChange,
  onSearchInputChange,
  onSearchSubmit,
}: OrderFiltersProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
      <nav aria-label="Lọc trạng thái thanh toán" className="flex flex-wrap items-center gap-1 text-[13px]">
        {paymentFilters.map((filter, index) => (
          <span key={filter.value} className="flex items-center gap-1">
            {index > 0 && <span className="text-[#c3c4c7]">|</span>}
            <button
              type="button"
              onClick={() => onPaymentStatusChange(filter.value)}
              className={
                paymentStatus === filter.value ? "font-semibold text-[#1d2327]" : "text-[#2271b1] hover:text-[#135e96]"
              }
            >
              {filter.label}
            </button>
            {index === 0 && <span className="text-[#646970]">({total})</span>}
          </span>
        ))}
      </nav>
      <label className="flex w-full max-w-sm">
        <span className="sr-only">Tìm mã đơn hoặc khách hàng</span>
        <input
          value={searchInput}
          onChange={(event) => onSearchInputChange(event.target.value)}
          placeholder="Tìm mã đơn, tên hoặc số điện thoại…"
          className="min-w-0 flex-1 rounded-l border border-[#8c8f94] bg-white px-3 py-1.5 text-[13px] outline-none focus:border-[#2271b1] focus:ring-1 focus:ring-[#2271b1]"
        />
        <button
          type="button"
          onClick={onSearchSubmit}
          className="rounded-r border border-l-0 border-[#2271b1] bg-[#f6f7f7] px-3 text-[13px] text-[#2271b1] hover:bg-[#f0f6fc]"
        >
          Tìm
        </button>
      </label>
    </div>
  );
}
