import { MetaBox } from "../../components/meta-box";
import { adminFieldClassName } from "../../components/form-styles";

type Dimensions = { weight: number; length: number; width: number; height: number };

const FIELDS: { key: keyof Dimensions; label: string; unit: string }[] = [
  { key: "weight", label: "Khối lượng *", unit: "g" },
  { key: "length", label: "Dài", unit: "cm" },
  { key: "width", label: "Rộng", unit: "cm" },
  { key: "height", label: "Cao", unit: "cm" },
];

/** Khối lượng & kích thước đóng gói — dùng để tính phí ViettelPost. */
export function ProductShippingBox({
  value,
  onChange,
}: {
  value: Dimensions;
  onChange: (patch: Partial<Dimensions>) => void;
}) {
  return (
    <MetaBox title="Vận chuyển" bodyClassName="grid grid-cols-2 gap-3 p-4 text-[13px]">
      {FIELDS.map((field) => (
        <label key={field.key} className="block">
          <span className="mb-1 block text-[12px] font-medium text-[#1d2327]">
            {field.label} ({field.unit})
          </span>
          <input
            type="number"
            min="0"
            step="1"
            className={adminFieldClassName}
            value={value[field.key] || ""}
            onChange={(event) => onChange({ [field.key]: Math.max(0, Math.round(Number(event.target.value))) })}
          />
        </label>
      ))}
      <p className="col-span-2 text-[12px] text-[#646970]">Khối lượng đã gồm hộp; bắt buộc để tính phí vận chuyển.</p>
    </MetaBox>
  );
}
