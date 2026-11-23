"use client";

interface DeleteConfirmModalProps {
  isOpen: boolean;
  productName: string;
  loading: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DeleteConfirmModal({
  isOpen,
  productName,
  loading,
  onConfirm,
  onCancel,
}: DeleteConfirmModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 transition-opacity"
      onClick={loading ? undefined : onCancel}
    >
      <div
        className="w-full max-w-md rounded-[3px] border border-[#c3c4c7] bg-white shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center gap-2.5 border-b border-[#dcdcde] bg-[#f6f7f7] px-4 py-3">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#fcf0f1] text-[#d63638]">
            <svg
              className="size-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
              <line x1="10" x2="10" y1="11" y2="17" />
              <line x1="14" x2="14" y1="11" y2="17" />
            </svg>
          </div>
          <h3 className="font-semibold text-[14px] text-[#1d2327]">
            Xác nhận xóa sản phẩm
          </h3>
        </div>

        {/* Modal Body */}
        <div className="p-4 space-y-2 text-[13px] text-[#2c3338]">
          <p>
            Bạn có chắc chắn muốn xóa vĩnh viễn sản phẩm:
          </p>
          <p className="rounded-[2px] border border-[#e5e5e7] bg-[#f0f0f1] px-3 py-2 font-medium text-[#1d2327]">
            &quot;{productName}&quot;
          </p>
          <p className="text-[12px] text-[#8c8f94] pt-1">
            ⚠️ Thao tác này sẽ xóa toàn bộ dữ liệu biến thể, SKU và ảnh liên kết. Bạn không thể hoàn tác sau khi xóa.
          </p>
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#dcdcde] bg-[#f6f7f7] px-4 py-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-[3px] border border-[#8c8f94] bg-white px-3.5 py-1.5 text-[13px] text-[#2c3338] hover:bg-[#f0f0f1] cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-[3px] border border-[#d63638] bg-[#d63638] px-4 py-1.5 text-[13px] font-medium text-white hover:bg-[#b32d2e] cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && (
              <span className="size-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            )}
            <span>{loading ? "Đang xóa…" : "Xóa vĩnh viễn"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
