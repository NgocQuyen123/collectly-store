"use client";

import { useState } from "react";
import { getAddresses } from "@/features/users/api";
import type { UserAddress } from "@/features/users/types";
import { useApiQuery } from "@/lib/use-api-query";

/** Chọn địa chỉ giao hàng từ sổ địa chỉ (mặc định chọn địa chỉ mặc định). */
export function useCheckoutAddress() {
  const list = useApiQuery("checkout-addresses", getAddresses);
  const [selectedId, setSelectedId] = useState("");
  const addresses = list.data ?? [];
  const selected: UserAddress | undefined =
    addresses.find((address) => address._id === selectedId) ??
    addresses.find((address) => address.isDefault) ??
    addresses[0];
  return { addresses, loaded: !!list.data, error: list.error, selected, select: setSelectedId };
}
