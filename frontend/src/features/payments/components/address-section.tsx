import type { UserAddress } from "@/features/users/types";
import type { AddressForm } from "../hooks/useAddressForm";
import type { ShippingQuote } from "../hooks/useShippingQuote";

const labelClass = "block text-xs font-semibold text-[#5d6259]";
const inputClass =
  "mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c]";

/** Bước 1: thông tin người nhận, khu vực ViettelPost và nút lấy báo giá. */
export function AddressSection({
  address,
  shipping,
  savedAddresses,
}: {
  address: AddressForm;
  shipping: ShippingQuote;
  savedAddresses: UserAddress[];
}) {
  return (
    <div className="border border-[var(--line)] bg-white p-6">
      <span className="eyebrow">1. ĐỊA CHỈ GIAO HÀNG</span>
      <h2 className="mt-2 text-2xl font-medium tracking-tight">Thông tin người nhận & khu vực</h2>

      {savedAddresses.length > 0 && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold text-[#5d6259]">Địa chỉ đã lưu:</p>
          <div className="flex flex-wrap gap-2">
            {savedAddresses.map((addr, idx) => (
              <button
                type="button"
                key={`${addr.phone}-${idx}`}
                onClick={() => address.applySavedAddress(addr)}
                className="border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs hover:border-[#8fa35c]"
              >
                {addr.receiver} · {addr.detail}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Họ tên người nhận
          <input
            value={address.receiver}
            onChange={(event) => address.setReceiver(event.target.value)}
            placeholder="Nguyễn Văn A"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Số điện thoại
          <input
            value={address.phone}
            onChange={(event) => address.setPhone(event.target.value)}
            placeholder="09xx xxx xxx"
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className={labelClass}>
          Tỉnh / Thành phố (ViettelPost v3)
          <select
            value={address.selectedProvinceId}
            onChange={(event) => void address.changeProvince(event.target.value)}
            className={inputClass}
          >
            <option value="">-- Chọn Tỉnh/TP --</option>
            {address.provinces.map((province) => (
              <option key={province.provinceId} value={province.provinceId}>
                {province.provinceName}
              </option>
            ))}
          </select>
        </label>

        <label className={labelClass}>
          Phường / Xã (ViettelPost v3)
          <select
            value={address.selectedWardId}
            disabled={!address.selectedProvinceId || address.loadingWards}
            onChange={(event) => address.changeWard(event.target.value)}
            className={`${inputClass} disabled:bg-[#f5f5f2]`}
          >
            <option value="">{address.loadingWards ? "Đang tải phường/xã..." : "-- Chọn Phường/Xã --"}</option>
            {address.wards.map((ward) => (
              <option key={ward.wardId} value={ward.wardId}>
                {ward.wardName}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_140px]">
        <label className={labelClass}>
          Số nhà, tên đường / địa chỉ chi tiết
          <input
            value={address.streetAddress}
            onChange={(event) => address.changeStreetAddress(event.target.value)}
            placeholder="VD: Số 12 Nguyễn Trãi"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Khối lượng (gram)
          <input
            type="number"
            min={50}
            step={50}
            value={shipping.productWeight}
            onChange={(event) => shipping.setProductWeight(Math.max(50, Number(event.target.value) || 50))}
            className={inputClass}
          />
        </label>
      </div>

      {address.fullAddressDetail && (
        <p className="mt-3 text-xs text-[var(--muted)]">
          Địa chỉ gửi tra cứu cước: <strong>{address.fullAddressDetail}</strong>
        </p>
      )}

      <div className="mt-4">
        <button
          type="button"
          onClick={() => void shipping.fetchServices()}
          disabled={shipping.loading}
          className="button button-small"
        >
          {shipping.loading ? "Đang tính giá cước..." : "Lấy dịch vụ & tính giá cước ViettelPost"}
        </button>
      </div>
    </div>
  );
}
