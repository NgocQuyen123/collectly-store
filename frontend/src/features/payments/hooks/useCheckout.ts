"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { QuoteInput } from "@/features/orders/types";
import { errorText } from "@/lib/api";
import { notifyCartChanged } from "@/lib/browser-storage";
import { createPayment } from "../api";
import { readCheckoutSource } from "../checkout-source";
import type { PaymentMethod, PaymentResponse } from "../types";
import { useCheckoutAddress } from "./useCheckoutAddress";
import { useCheckoutItems } from "./useCheckoutItems";
import { useCheckoutQuote } from "./useCheckoutQuote";
import { useShippingServices } from "./useShippingServices";

/** Thanh toán (UC15): địa chỉ → vận chuyển → phương thức → mã giảm giá → đặt hàng. */
export function useCheckout() {
  const params = useSearchParams();
  const router = useRouter();
  const source = useMemo(() => readCheckoutSource(params), [params]);
  const checkoutItems = useCheckoutItems(source);
  const address = useCheckoutAddress();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("bank");
  const [serviceCode, setServiceCode] = useState("");
  const [couponInput, setCouponInput] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [codResult, setCodResult] = useState<PaymentResponse | null>(null);

  const couponCode = (couponInput ?? checkoutItems.cartCoupon).trim();
  const selected = address.selected;
  const quoteInput = useMemo<QuoteInput | null>(
    () =>
      checkoutItems.items.length
        ? {
            items: checkoutItems.items,
            shippingAddress: selected
              ? {
                  receiver: selected.receiver,
                  phone: selected.phone,
                  detail: selected.detail,
                  provinceId: selected.provinceId,
                  provinceName: selected.provinceName,
                  districtId: selected.districtId,
                  wardId: selected.wardId,
                  wardName: selected.wardName,
                }
              : undefined,
            paymentMethod,
            serviceCode: serviceCode || undefined,
            couponCode: couponCode || undefined,
          }
        : null,
    [checkoutItems.items, selected, paymentMethod, serviceCode, couponCode],
  );
  const quote = useCheckoutQuote(quoteInput);
  const services = useShippingServices(
    selected,
    quote.data?.totalWeight ?? 0,
    quote.data?.subtotal ?? 0,
    paymentMethod === "cod",
  );

  const placeOrder = async () => {
    if (!quoteInput?.shippingAddress) return setError("Vui lòng chọn địa chỉ giao hàng.");
    if (quote.data?.coupon?.error) return setError(quote.data.coupon.error);
    setSubmitting(true);
    setError("");
    try {
      const result = await createPayment({
        items: quoteInput.items,
        shippingAddress: quoteInput.shippingAddress,
        paymentMethod,
        shipping: quote.data?.shipping?.serviceCode
          ? { orderService: quote.data.shipping.serviceCode, serviceName: quote.data.shipping.serviceName }
          : undefined,
        couponCode: couponCode || undefined,
        note: note.trim() || undefined,
        source: source.kind === "cart" ? "cart" : "buy_now",
      });
      notifyCartChanged();
      if (result.paymentMethod === "bank") router.replace(`/thanh-toan/${result.orderId}`);
      else setCodResult(result);
    } catch (cause) {
      setError(errorText(cause, "Không đặt được hàng. Vui lòng thử lại."));
      quote.reload();
    } finally {
      setSubmitting(false);
    }
  };

  return {
    invalid: source.kind === "invalid",
    items: checkoutItems,
    address,
    paymentMethod,
    setPaymentMethod,
    serviceCode: serviceCode || quote.data?.shipping?.serviceCode || "",
    setServiceCode,
    services: services.services,
    couponCode,
    applyCoupon: (code: string) => setCouponInput(code.toUpperCase()),
    removeCoupon: () => setCouponInput(""),
    note,
    setNote,
    quote,
    submitting,
    error,
    codResult,
    placeOrder,
  };
}
