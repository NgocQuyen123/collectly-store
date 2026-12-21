import type { WaybillDraft } from "../types";

const size = (item: { length?: number; width?: number; height?: number }) =>
  item.length && item.width && item.height ? `${item.length} × ${item.width} × ${item.height} cm` : "—";

/** Thông số gói hàng lấy tự động từ sản phẩm trong đơn. */
export function WaybillParcel({ draft }: { draft: WaybillDraft }) {
  return (
    <div className="border border-[#dcdcde] p-3">
      <div className="mb-1 font-semibold">Hàng gửi (lấy từ thông tin sản phẩm)</div>
      {draft.items.map((item) => (
        <div key={item.sku} className="flex justify-between gap-3 border-b border-[#f0f0f1] py-1">
          <span>
            {item.name} × {item.quantity}
          </span>
          <span className="text-right text-[#50575e]">
            {item.weight} g · {size(item)}
          </span>
        </div>
      ))}
      <div className="mt-1 flex justify-between gap-3 font-semibold">
        <span>Cả gói</span>
        <span>
          {draft.weight} g · {size(draft)}
        </span>
      </div>
      {draft.missingInfo.length > 0 && (
        <p className="mt-2 text-[12px] text-[#996800]">
          Chưa khai đủ khối lượng / kích thước: {draft.missingInfo.join(", ")}. Hãy bổ sung ở trang sửa sản phẩm, nếu
          không hệ thống dùng khối lượng mặc định và bỏ trống kích thước.
        </p>
      )}
    </div>
  );
}
