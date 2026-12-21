"use client";

import { useState } from "react";
import { errorText } from "@/lib/api";
import { PHONE_PATTERN, type AddressInput, type UserAddress } from "../types";
import { useLocationPicker } from "./useLocationPicker";

type Draft = Omit<AddressInput, "provinceId" | "wardId"> & { provinceId: number; wardId: number };

const toDraft = (address?: UserAddress | null): Draft => ({
  receiver: address?.receiver ?? "",
  phone: address?.phone ?? "",
  detail: address?.detail ?? "",
  provinceId: address?.provinceId ?? 0,
  provinceName: address?.provinceName ?? "",
  districtId: address?.districtId,
  wardId: address?.wardId ?? 0,
  wardName: address?.wardName ?? "",
  isDefault: address?.isDefault ?? false,
});

function validate(draft: Draft) {
  const errors: Partial<Record<keyof Draft, string>> = {};
  if (!draft.receiver.trim()) errors.receiver = "Vui lòng nhập tên người nhận.";
  if (!PHONE_PATTERN.test(draft.phone.trim())) errors.phone = "Số điện thoại không hợp lệ.";
  if (!draft.provinceId) errors.provinceId = "Vui lòng chọn Tỉnh/Thành phố.";
  if (!draft.wardId) errors.wardId = "Vui lòng chọn Phường/Xã.";
  if (!draft.detail.trim()) errors.detail = "Vui lòng nhập số nhà, tên đường.";
  return errors;
}

/** Form thêm / sửa địa chỉ (UC07). */
export function useAddressForm(initial: UserAddress | null, onSubmit: (input: AddressInput) => Promise<void>) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const locations = useLocationPicker(draft.provinceId || undefined);

  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  return {
    draft,
    errors,
    error: error || locations.error || "",
    saving,
    provinces: locations.provinces,
    wards: locations.wards,
    loadingWards: locations.loadingWards,
    set,
    selectProvince(id: number) {
      const province = locations.provinces.find((item) => item.provinceId === id);
      set({ provinceId: id, provinceName: province?.provinceName ?? "", wardId: 0, wardName: "", districtId: undefined });
    },
    selectWard(id: number) {
      const ward = locations.wards.find((item) => item.wardId === id);
      set({ wardId: id, wardName: ward?.wardName ?? "", districtId: ward?.districtId });
    },
    async submit() {
      const found = validate(draft);
      setErrors(found);
      if (Object.keys(found).length) return;
      setSaving(true);
      setError("");
      try {
        await onSubmit({ ...draft, receiver: draft.receiver.trim(), phone: draft.phone.trim(), detail: draft.detail.trim() });
      } catch (cause) {
        setError(errorText(cause, "Không lưu được địa chỉ."));
      } finally {
        setSaving(false);
      }
    },
  };
}
