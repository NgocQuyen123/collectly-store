"use client";

import { AdminField } from "../../components/admin-field";
import { adminFieldClassName } from "../../components/form-styles";
import { useLocations } from "../hooks/useLocations";
import type { AddressDraft } from "../order-form-model";

/** Người nhận + địa chỉ giao hàng (Tỉnh/TP → Phường/Xã của ViettelPost). `contactOnly` = chỉ tên + SĐT (nhận tại cửa hàng). */
export function AddressFields({
  value,
  onChange,
  contactOnly,
}: {
  value: AddressDraft;
  onChange: (patch: Partial<AddressDraft>) => void;
  contactOnly?: boolean;
}) {
  const locations = useLocations(contactOnly ? undefined : value.provinceId);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <AdminField label="Người nhận">
        <input
          className={adminFieldClassName}
          maxLength={120}
          value={value.receiver}
          onChange={(event) => onChange({ receiver: event.target.value })}
        />
      </AdminField>
      <AdminField label="Số điện thoại">
        <input
          className={adminFieldClassName}
          inputMode="tel"
          maxLength={20}
          value={value.phone}
          onChange={(event) => onChange({ phone: event.target.value })}
        />
      </AdminField>
      {!contactOnly && (
        <>
          <AdminField label="Tỉnh / Thành phố">
            <select
              className={adminFieldClassName}
              value={value.provinceId ?? ""}
              onChange={(event) => {
                const province = locations.provinces.find((item) => item.provinceId === Number(event.target.value));
                onChange({
                  provinceId: province?.provinceId,
                  provinceName: province?.provinceName,
                  districtId: undefined,
                  wardId: undefined,
                  wardName: undefined,
                });
              }}
            >
              <option value="">— Chọn tỉnh / thành —</option>
              {locations.provinces.map((province) => (
                <option key={province.provinceId} value={province.provinceId}>
                  {province.provinceName}
                </option>
              ))}
            </select>
          </AdminField>
          <AdminField label="Phường / Xã" hint={locations.loadingWards ? "Đang tải phường / xã…" : undefined}>
            <select
              className={adminFieldClassName}
              value={value.wardId ?? ""}
              disabled={!value.provinceId}
              onChange={(event) => {
                const ward = locations.wards.find((item) => item.wardId === Number(event.target.value));
                onChange({ wardId: ward?.wardId, wardName: ward?.wardName, districtId: ward?.districtId });
              }}
            >
              <option value="">— Chọn phường / xã —</option>
              {/* Phường đang lưu trong đơn nhưng chưa tải danh sách → vẫn hiện để không mất giá trị. */}
              {value.wardId && !locations.wards.some((ward) => ward.wardId === value.wardId) && (
                <option value={value.wardId}>{value.wardName ?? value.wardId}</option>
              )}
              {locations.wards.map((ward) => (
                <option key={ward.wardId} value={ward.wardId}>
                  {ward.wardName}
                </option>
              ))}
            </select>
          </AdminField>
          <div className="sm:col-span-2">
            <AdminField label="Số nhà, tên đường">
              <input
                className={adminFieldClassName}
                maxLength={500}
                value={value.detail}
                onChange={(event) => onChange({ detail: event.target.value })}
              />
            </AdminField>
          </div>
        </>
      )}
      {locations.error && <p className="text-[12px] text-[#d63638] sm:col-span-2">{locations.error}</p>}
    </div>
  );
}
