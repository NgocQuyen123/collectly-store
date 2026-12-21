"use client";

import { calculateShippingPrices } from "@/features/shipping/api";
import type { UserAddress } from "@/features/users/types";
import { formatAddress } from "@/features/users/types";
import { useApiQuery } from "@/lib/use-api-query";

/** Các dịch vụ ViettelPost khả dụng cho địa chỉ + khối lượng; lỗi thì để trống (server dùng dịch vụ mặc định). */
export function useShippingServices(address: UserAddress | undefined, weight: number, subtotal: number, cod: boolean) {
  const key = address && weight ? `services:${address._id}:${weight}:${cod ? subtotal : 0}` : null;
  const services = useApiQuery(key, () =>
    calculateShippingPrices({
      receiverAddress: address ? formatAddress(address) : "",
      receiverProvince: address?.provinceId,
      productType: "HH",
      productWeight: weight,
      productPrice: subtotal,
      moneyCollection: cod ? subtotal : 0,
      type: 1,
    }),
  );
  return { services: services.data?.services ?? [], loading: services.loading };
}
