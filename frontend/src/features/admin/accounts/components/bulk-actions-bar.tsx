type BulkActionsBarProps = {
  selectedCount: number;
  busy: boolean;
  onApply: () => void;
  onClear: () => void;
};

/** Thanh "Thao tác hàng loạt" (hiện chỉ có Xóa). */
export function BulkActionsBar({ selectedCount, busy, onApply, onClear }: BulkActionsBarProps) {
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 border border-[#c3c4c7] bg-white p-2.5 text-[13px]">
      <span className="mr-1">Thao tác hàng loạt</span>
      <select
        aria-label="Chọn thao tác hàng loạt"
        className="h-8 rounded-[2px] border border-[#8c8f94] bg-white px-2"
        defaultValue="delete"
      >
        <option value="delete">Xóa</option>
      </select>
      <button
        className="h-8 rounded-[3px] border border-[#2271b1] bg-white px-3 text-[#2271b1] hover:bg-[#f0f6fc] disabled:cursor-not-allowed disabled:opacity-50"
        disabled={busy || selectedCount === 0}
        onClick={onApply}
        type="button"
      >
        Áp dụng
      </button>
      <span aria-live="polite" className="text-[#646970]">
        {selectedCount > 0 ? `Đã chọn ${selectedCount} tài khoản` : "Chọn tài khoản bằng ô tích ở đầu mỗi dòng"}
      </span>
      {selectedCount > 0 && (
        <button className="ml-auto text-[#50575e] hover:text-[#1d2327]" onClick={onClear} type="button">
          Bỏ chọn
        </button>
      )}
    </div>
  );
}
