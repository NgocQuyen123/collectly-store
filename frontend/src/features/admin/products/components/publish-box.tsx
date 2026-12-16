import { formatDateTime } from "@/lib/format";
import { MetaBox } from "../../components/meta-box";

type PublishBoxProps = {
  isActive: boolean;
  isFeatured: boolean;
  isEditing: boolean;
  busy: boolean;
  createdAt?: string;
  updatedAt?: string;
  onActiveChange: (isActive: boolean) => void;
  onFeaturedChange: (isFeatured: boolean) => void;
  onCancel: () => void;
  onSubmit: () => void;
};

/** Hộp "Đăng sản phẩm": bật/tắt hiển thị, sản phẩm nổi bật, mốc thời gian, nút Hủy / Lưu. */
export function PublishBox({
  isActive,
  isFeatured,
  isEditing,
  busy,
  createdAt,
  updatedAt,
  onActiveChange,
  onFeaturedChange,
  onCancel,
  onSubmit,
}: PublishBoxProps) {
  return (
    <MetaBox
      title="Đăng sản phẩm"
      bodyClassName="space-y-3.5 p-4 text-[13px]"
      footer={
        <>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="cursor-pointer text-[12.5px] text-[#b32d2e] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={busy}
            className="cursor-pointer rounded-[3px] border border-[#2271b1] bg-[#2271b1] px-4 py-1.5 text-[13px] font-medium text-white hover:border-[#135e96] hover:bg-[#135e96] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? "Đang lưu…" : isEditing ? "Cập nhật sản phẩm" : "Đăng sản phẩm"}
          </button>
        </>
      }
    >
      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          checked={isActive}
          onChange={(event) => onActiveChange(event.target.checked)}
          className="mt-0.5 size-4 cursor-pointer rounded-[2px] border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1]"
        />
        <div>
          <div className="font-semibold text-[#1d2327]">Hiển thị công khai</div>
          <div className="text-[12px] text-[#50575e]">
            {isActive ? "Sản phẩm được kích hoạt và xuất hiện trên cửa hàng." : "Sản phẩm ở trạng thái Ẩn / Bản nháp."}
          </div>
        </div>
      </label>

      <label className="flex cursor-pointer items-start gap-2.5">
        <input
          type="checkbox"
          checked={isFeatured}
          onChange={(event) => onFeaturedChange(event.target.checked)}
          className="mt-0.5 size-4 cursor-pointer rounded-[2px] border-[#8c8f94] text-[#2271b1] focus:ring-[#2271b1]"
        />
        <div>
          <div className="font-semibold text-[#1d2327]">Sản phẩm nổi bật</div>
          <div className="text-[12px] text-[#50575e]">
            Hiện ở mục “Sản phẩm nổi bật” trên trang danh mục của sản phẩm.
          </div>
        </div>
      </label>

      {isEditing && (
        <div className="space-y-1 border-t border-[#f0f0f1] pt-2 text-[11.5px] text-[#646970]">
          {createdAt && <div>Ngày tạo: {formatDateTime(createdAt)}</div>}
          {updatedAt && <div>Cập nhật gần nhất: {formatDateTime(updatedAt)}</div>}
        </div>
      )}
    </MetaBox>
  );
}
