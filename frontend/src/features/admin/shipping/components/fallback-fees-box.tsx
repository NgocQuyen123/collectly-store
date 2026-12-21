import { MetaBox } from "../../components/meta-box";
import { adminFieldClassName } from "../../components/form-styles";
import type { FallbackFees } from "../types";

const FIELDS: { key: keyof FallbackFees; label: string }[] = [
  { key: "intraProvince", label: "Nội tỉnh" },
  { key: "intraRegion", label: "Nội miền" },
  { key: "interRegion", label: "Liên miền" },
  { key: "extraPer500g", label: "Mỗi 500g vượt" },
];

/** Bảng phí dự phòng dùng khi API ViettelPost không phản hồi. */
export function FallbackFeesBox({ fees, onChange }: { fees: FallbackFees; onChange: (fees: FallbackFees) => void }) {
  return (
    <MetaBox title="Phí dự phòng (VNĐ)" bodyClassName="grid grid-cols-2 gap-3 p-4 text-[13px]">
      {FIELDS.map((field) => (
        <label key={field.key} className="block">
          <span className="mb-1 block font-semibold">{field.label}</span>
          <input
            type="number"
            min="0"
            step="1000"
            className={adminFieldClassName}
            value={fees[field.key]}
            onChange={(event) => onChange({ ...fees, [field.key]: Math.max(0, Math.round(Number(event.target.value))) })}
          />
        </label>
      ))}
      <p className="col-span-2 text-[12px] text-[#646970]">Áp dụng khi không lấy được giá từ ViettelPost, để khách vẫn đặt hàng được.</p>
    </MetaBox>
  );
}
