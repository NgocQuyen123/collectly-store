import { MetaBox } from "../../components/meta-box";
import { adminFieldClassName } from "../../components/form-styles";
import type { ShippingSender, ViettelPostInventory } from "../types";

type Props = {
  sender: ShippingSender;
  inventories: ViettelPostInventory[] | null;
  onChange: (sender: ShippingSender) => void;
};

const TEXT_FIELDS: { key: "name" | "phone" | "address" | "provinceName"; label: string }[] = [
  { key: "name", label: "Tên người gửi" },
  { key: "phone", label: "Số điện thoại" },
  { key: "address", label: "Địa chỉ lấy hàng" },
  { key: "provinceName", label: "Tỉnh / TP" },
];

const ID_FIELDS: { key: "provinceId" | "districtId" | "wardId" | "groupAddressId" | "cusId"; label: string }[] = [
  { key: "provinceId", label: "Mã tỉnh" },
  { key: "districtId", label: "Mã quận/huyện" },
  { key: "wardId", label: "Mã phường/xã" },
  { key: "groupAddressId", label: "Mã kho (groupAddressId)" },
  { key: "cusId", label: "Mã khách hàng (cusId)" },
];

/** Địa chỉ kho gửi hàng; có thể chọn nhanh từ danh sách kho sau khi kiểm tra kết nối. */
export function SenderBox({ sender, inventories, onChange }: Props) {
  return (
    <MetaBox title="Kho gửi hàng" bodyClassName="space-y-3 p-4 text-[13px]">
      {inventories && inventories.length > 0 && (
        <label className="block">
          <span className="mb-1 block font-semibold">Chọn kho từ ViettelPost</span>
          <select
            className={adminFieldClassName}
            value={sender.groupAddressId ?? ""}
            onChange={(event) => {
              const picked = inventories.find((item) => String(item.groupAddressId) === event.target.value);
              if (picked) onChange({ ...sender, ...picked });
            }}
          >
            <option value="">— Chọn kho —</option>
            {inventories.map((item) => (
              <option key={item.groupAddressId} value={item.groupAddressId}>
                {item.name} — {item.address}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {TEXT_FIELDS.map((field) => (
          <label key={field.key} className={`block ${field.key === "address" ? "sm:col-span-2" : ""}`}>
            <span className="mb-1 block font-semibold">{field.label}</span>
            <input
              className={adminFieldClassName}
              value={sender[field.key] ?? ""}
              onChange={(event) => onChange({ ...sender, [field.key]: event.target.value })}
            />
          </label>
        ))}
        {ID_FIELDS.map((field) => (
          <label key={field.key} className="block">
            <span className="mb-1 block font-semibold">{field.label}</span>
            <input
              type="number"
              min="0"
              className={adminFieldClassName}
              value={sender[field.key] ?? ""}
              onChange={(event) =>
                onChange({ ...sender, [field.key]: event.target.value ? Math.round(Number(event.target.value)) : undefined })
              }
            />
          </label>
        ))}
      </div>
    </MetaBox>
  );
}
