import { useEffect, useState } from "react";
import { createOnlinePayment, getOnlinePaymentStatus, type OnlinePayment } from "@/features/payments/api";
import type { Product, ProductVariant } from "@/features/products/types";
import type { AddressForm } from "./useAddressForm";
import type { ShippingQuote } from "./useShippingQuote";

export type OnlinePaymentStatus = "pending" | "paid" | "expired" | "not_found";

const STATUS_POLL_INTERVAL_MS = 3000;

/** Gửi đơn hàng lên backend và theo dõi trạng thái thanh toán QR. */
export function useOrderSubmission(params: {
  product: Product | null;
  variant: ProductVariant | null;
  quantity: number;
  address: AddressForm;
  shipping: ShippingQuote;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [orderResult, setOrderResult] = useState<OnlinePayment | null>(null);
  const [onlineStatus, setOnlineStatus] = useState<OnlinePaymentStatus>("pending");

  // Đơn chuyển khoản: hỏi trạng thái định kỳ cho tới khi đã thanh toán hoặc hết hạn.
  useEffect(() => {
    if (!orderResult || orderResult.paymentMethod !== "bank") return;
    if (onlineStatus === "paid" || onlineStatus === "expired") return;

    const timer = window.setInterval(() => {
      getOnlinePaymentStatus(orderResult.code)
        .then((res) => setOnlineStatus(res.status))
        .catch(() => undefined);
    }, STATUS_POLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [orderResult, onlineStatus]);

  async function submit() {
    const { product, variant, quantity, address, shipping } = params;
    if (!product || !variant) return;
    if (!address.receiver.trim() || !address.phone.trim() || !address.fullAddressDetail) {
      setSubmitError("Vui lòng nhập đầy đủ người nhận, số điện thoại và địa chỉ.");
      return;
    }
    if (!shipping.selectedServiceCode) {
      setSubmitError("Vui lòng bấm 'Tính giá cước' và chọn dịch vụ vận chuyển trước khi thanh toán.");
      return;
    }

    const { effectiveProvinceId, effectiveDistrictId, effectiveWardId } = shipping;
    setSubmitting(true);
    setSubmitError("");
    try {
      const canUseIds = Boolean(effectiveProvinceId && effectiveDistrictId && effectiveWardId);
      const response = await createOnlinePayment({
        items: [{ productId: product._id, sku: variant.sku, quantity }],
        shippingAddress: {
          receiver: address.receiver.trim(),
          phone: address.phone.trim(),
          detail: address.fullAddressDetail,
          provinceId: effectiveProvinceId,
          provinceName: address.selectedProvince?.provinceName,
          districtId: effectiveDistrictId,
          wardId: effectiveWardId,
          wardName: address.selectedWard?.wardName,
        },
        paymentMethod: shipping.paymentMethod,
        shipping: {
          mode: canUseIds ? "ids" : "nlp",
          orderService: shipping.selectedServiceCode,
          serviceName: shipping.selectedService?.serviceName,
          receiverProvince: effectiveProvinceId,
          receiverDistrict: effectiveDistrictId,
          receiverWard: effectiveWardId,
          productWeight: shipping.productWeight,
          productType: "HH",
          nationalType: 1,
        },
        source: "web-checkout",
      });
      setOrderResult(response);
      setOnlineStatus("pending");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Không thể tạo đơn thanh toán.");
    } finally {
      setSubmitting(false);
    }
  }

  return { submit, submitting, submitError, orderResult, onlineStatus };
}
