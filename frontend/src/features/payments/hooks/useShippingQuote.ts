import { useState } from "react";
import type { PaymentMethod } from "@/features/payments/api";
import {
  calculateShippingPriceByIds,
  calculateShippingPrices,
  type ShippingFeeQuote,
  type ShippingResolvedAddress,
  type ShippingServiceOption,
} from "@/features/shipping/api";
import type { AddressForm } from "./useAddressForm";

const errorMessage = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

/**
 * Báo giá vận chuyển ViettelPost + phương thức thanh toán.
 * Phí phụ thuộc phương thức: COD thu hộ tiền hàng (MONEY_COLLECTION = subtotal), online thu hộ 0đ.
 */
export function useShippingQuote(address: AddressForm, subtotal: number) {
  const [productWeight, setProductWeight] = useState(500);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("bank");
  const [services, setServices] = useState<ShippingServiceOption[]>([]);
  const [selectedServiceCode, setSelectedServiceCode] = useState("");
  const [resolvedAddress, setResolvedAddress] = useState<ShippingResolvedAddress | null>(null);
  const [exactQuote, setExactQuote] = useState<ShippingFeeQuote | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { selectedProvinceId, selectedWardId, selectedWard, fullAddressDetail } = address;
  const selectedService = services.find((item) => item.serviceCode === selectedServiceCode);

  // ID địa chỉ ưu tiên lựa chọn của người dùng, sau đó tới địa chỉ ViettelPost đã nhận diện.
  const provinceIdFrom = (resolved: ShippingResolvedAddress | null) =>
    (typeof selectedProvinceId === "number" ? selectedProvinceId : undefined) ?? resolved?.provinceId ?? undefined;
  const districtIdFrom = (resolved: ShippingResolvedAddress | null) =>
    selectedWard?.districtId ?? resolved?.districtId ?? undefined;
  const wardIdFrom = (resolved: ShippingResolvedAddress | null) =>
    (typeof selectedWardId === "number" ? selectedWardId : undefined) ?? resolved?.wardId ?? undefined;

  const effectiveProvinceId = provinceIdFrom(resolvedAddress);
  const effectiveDistrictId = districtIdFrom(resolvedAddress);
  const effectiveWardId = wardIdFrom(resolvedAddress);

  const shippingFee = exactQuote?.moneyTotal ?? selectedService?.fee ?? 0;

  /** Xoá toàn bộ báo giá (khi đổi tỉnh). */
  function reset() {
    setServices([]);
    setSelectedServiceCode("");
    setResolvedAddress(null);
    setExactQuote(null);
    setError("");
  }

  /** Xoá danh sách dịch vụ (khi đổi phường/xã hoặc địa chỉ chi tiết). */
  function clearServices() {
    setServices([]);
    setSelectedServiceCode("");
    setExactQuote(null);
  }

  function estimateByAddress(moneyCollection: number) {
    return calculateShippingPrices({
      receiverAddress: fullAddressDetail,
      receiverProvince: typeof selectedProvinceId === "number" ? selectedProvinceId : undefined,
      productType: "HH",
      productWeight,
      productPrice: subtotal,
      moneyCollection,
      type: 1,
    });
  }

  /** Tính lại cước cho một phương thức + dịch vụ: theo ID nếu đủ địa chỉ, ngược lại theo địa chỉ chữ. */
  async function refreshQuote(nextMethod: PaymentMethod, nextServiceCode: string) {
    const targetProvince = provinceIdFrom(resolvedAddress);
    const targetDistrict = districtIdFrom(resolvedAddress);
    const targetWard = wardIdFrom(resolvedAddress);
    const moneyCollection = nextMethod === "cod" ? subtotal : 0;

    if (targetProvince && targetDistrict && targetWard && nextServiceCode) {
      const quote = await calculateShippingPriceByIds({
        receiverProvince: targetProvince,
        receiverDistrict: targetDistrict,
        receiverWard: targetWard,
        productType: "HH",
        productWeight,
        productPrice: subtotal,
        moneyCollection,
        nationalType: 1,
        orderService: nextServiceCode,
      });
      setExactQuote(quote);
      return;
    }

    if (fullAddressDetail) {
      const estimate = await estimateByAddress(moneyCollection);
      setServices(estimate.services);
      setResolvedAddress(estimate.receiverAddress);
      const matched = estimate.services.find((item) => item.serviceCode === nextServiceCode) ?? services[0];
      if (matched) setSelectedServiceCode(matched.serviceCode);
      setExactQuote(null);
    }
  }

  async function runWithLoading(task: () => Promise<void>, fallbackError: string) {
    setLoading(true);
    setError("");
    try {
      await task();
    } catch (cause) {
      setError(errorMessage(cause, fallbackError));
    } finally {
      setLoading(false);
    }
  }

  /** Lấy danh sách dịch vụ theo địa chỉ và chọn sẵn gói rẻ nhất. */
  async function fetchServices() {
    if (!fullAddressDetail) {
      setError("Vui lòng chọn Tỉnh/TP, Phường/Xã hoặc nhập địa chỉ nhận hàng.");
      return;
    }

    setLoading(true);
    setError("");
    setExactQuote(null);
    try {
      const estimate = await estimateByAddress(paymentMethod === "cod" ? subtotal : 0);
      setServices(estimate.services);
      setResolvedAddress(estimate.receiverAddress);
      if (estimate.services.length === 0) {
        setSelectedServiceCode("");
        setError("Không tìm thấy dịch vụ ViettelPost phù hợp cho địa chỉ này.");
        return;
      }
      const cheapest = [...estimate.services].sort((a, b) => a.fee - b.fee)[0];
      setSelectedServiceCode(cheapest.serviceCode);
    } catch (cause) {
      setServices([]);
      setSelectedServiceCode("");
      setError(errorMessage(cause, "Không thể tính giá cước vận chuyển."));
    } finally {
      setLoading(false);
    }
  }

  async function changePaymentMethod(nextMethod: PaymentMethod) {
    setPaymentMethod(nextMethod);
    if (!selectedServiceCode && !fullAddressDetail) return;
    await runWithLoading(
      () => refreshQuote(nextMethod, selectedServiceCode),
      "Không thể cập nhật giá cước theo phương thức thanh toán.",
    );
  }

  async function selectService(serviceCode: string) {
    setSelectedServiceCode(serviceCode);
    setExactQuote(null);
    if (effectiveProvinceId && effectiveDistrictId && effectiveWardId) {
      await runWithLoading(
        () => refreshQuote(paymentMethod, serviceCode),
        "Không thể tính lại cước cho dịch vụ đã chọn.",
      );
    }
  }

  return {
    productWeight,
    setProductWeight,
    paymentMethod,
    services,
    selectedServiceCode,
    selectedService,
    exactQuote,
    loading,
    error,
    setError,
    shippingFee,
    effectiveProvinceId,
    effectiveDistrictId,
    effectiveWardId,
    reset,
    clearServices,
    fetchServices,
    changePaymentMethod,
    selectService,
  };
}

export type ShippingQuote = ReturnType<typeof useShippingQuote>;
