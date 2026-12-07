import { useState } from "react";
import { getWards, type Province, type Ward } from "@/features/locations/api";
import type { UserAddress } from "@/features/users/types";

type AddressFormCallbacks = {
  /** Đổi tỉnh: phải xoá toàn bộ báo giá vận chuyển cũ. */
  onProvinceChange: () => void;
  /** Đổi phường/xã hoặc địa chỉ chi tiết: danh sách dịch vụ cũ không còn đúng. */
  onAddressDetailChange: () => void;
  onError: (message: string) => void;
};

/** State form địa chỉ giao hàng: người nhận, Tỉnh/TP → Phường/Xã, địa chỉ chi tiết. */
export function useAddressForm(callbacks: AddressFormCallbacks) {
  const [receiver, setReceiver] = useState("");
  const [phone, setPhone] = useState("");
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loadingWards, setLoadingWards] = useState(false);
  const [selectedProvinceId, setSelectedProvinceId] = useState<number | "">("");
  const [selectedWardId, setSelectedWardId] = useState<number | "">("");
  const [streetAddress, setStreetAddress] = useState("");

  const selectedProvince = provinces.find((item) => item.provinceId === selectedProvinceId);
  const selectedWard = wards.find((item) => item.wardId === selectedWardId);

  /** Địa chỉ đầy đủ gửi đi tra cứu cước: "số nhà, phường/xã, tỉnh/TP". */
  const fullAddressDetail = [streetAddress.trim(), selectedWard?.wardName, selectedProvince?.provinceName]
    .filter(Boolean)
    .join(", ");

  async function changeProvince(rawValue: string) {
    const nextId = rawValue ? Number(rawValue) : "";
    setSelectedProvinceId(nextId);
    setSelectedWardId("");
    setWards([]);
    callbacks.onProvinceChange();

    if (typeof nextId === "number") {
      setLoadingWards(true);
      try {
        setWards(await getWards(nextId));
      } catch (error) {
        callbacks.onError(error instanceof Error ? error.message : "Không tải được danh sách phường/xã.");
      } finally {
        setLoadingWards(false);
      }
    }
  }

  function changeWard(rawValue: string) {
    setSelectedWardId(rawValue ? Number(rawValue) : "");
    callbacks.onAddressDetailChange();
  }

  function changeStreetAddress(value: string) {
    setStreetAddress(value);
    callbacks.onAddressDetailChange();
  }

  /** Điền nhanh từ địa chỉ đã lưu trong hồ sơ. */
  function applySavedAddress(address: UserAddress) {
    setReceiver(address.receiver);
    setPhone(address.phone);
    setStreetAddress(address.detail);
  }

  /** Điền giá trị mặc định khi tải trang, không ghi đè thứ người dùng đã nhập. */
  function applyDefaults(defaults: { receiver?: string; phone?: string; detail?: string }) {
    if (defaults.receiver) setReceiver((prev) => prev || defaults.receiver!);
    if (defaults.phone) setPhone((prev) => prev || defaults.phone!);
    if (defaults.detail) setStreetAddress((prev) => prev || defaults.detail!);
  }

  return {
    receiver,
    setReceiver,
    phone,
    setPhone,
    provinces,
    setProvinces,
    wards,
    loadingWards,
    selectedProvinceId,
    selectedWardId,
    selectedProvince,
    selectedWard,
    streetAddress,
    fullAddressDetail,
    changeProvince,
    changeWard,
    changeStreetAddress,
    applySavedAddress,
    applyDefaults,
  };
}

export type AddressForm = ReturnType<typeof useAddressForm>;
