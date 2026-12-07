"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { AddressSection } from "./components/address-section";
import { OrderResult } from "./components/order-result";
import { OrderSummary } from "./components/order-summary";
import { PaymentMethodSection } from "./components/payment-method-section";
import { ShippingServicesSection } from "./components/shipping-services-section";
import { useAddressForm } from "./hooks/useAddressForm";
import { useCheckoutData } from "./hooks/useCheckoutData";
import { useOrderSubmission } from "./hooks/useOrderSubmission";
import { useShippingQuote } from "./hooks/useShippingQuote";

/** Trang thanh toán một sản phẩm: địa chỉ → gói vận chuyển → phương thức → đặt hàng. */
export function CheckoutPage() {
  const searchParams = useSearchParams();
  const productId = searchParams.get("productId") ?? "";
  const sku = searchParams.get("sku") ?? "";
  const initialQty = Math.max(1, Number.parseInt(searchParams.get("quantity") || "1", 10) || 1);
  const [quantity, setQuantity] = useState(initialQty);

  // Các callback chỉ chạy khi người dùng thao tác, lúc đó `shipping` đã được khởi tạo.
  const address = useAddressForm({
    onProvinceChange: () => shipping.reset(),
    onAddressDetailChange: () => shipping.clearServices(),
    onError: (message) => shipping.setError(message),
  });

  const { hasToken, loading, loadError, product, savedAddresses } = useCheckoutData(
    productId,
    ({ profile, provinces }) => {
      address.setProvinces(provinces);
      address.applyDefaults({ receiver: profile.name, phone: profile.phone });
      const addresses = profile.addresses ?? [];
      const defaultAddress = addresses.find((item) => item.isDefault) ?? addresses[0];
      if (defaultAddress) {
        address.applyDefaults({
          receiver: defaultAddress.receiver,
          phone: defaultAddress.phone,
          detail: defaultAddress.detail,
        });
      }
    },
  );

  const selectedVariant = product
    ? (product.variants.find((variant) => variant.sku === sku) ??
      product.variants.find((variant) => variant.stock > 0) ??
      product.variants[0])
    : null;
  const subtotal = selectedVariant ? selectedVariant.price * quantity : 0;

  const shipping = useShippingQuote(address, subtotal);
  const order = useOrderSubmission({ product, variant: selectedVariant, quantity, address, shipping });

  if (loading) return <LoadingMessage />;

  if (!hasToken) {
    return (
      <div className="profile-gate">
        <span className="eyebrow">THANH TOÁN</span>
        <h1 className="mt-2 text-3xl font-medium tracking-tight">Đăng nhập để tiếp tục</h1>
        <p className="muted mt-2">
          Bạn cần đăng nhập tài khoản khách hàng để chọn địa chỉ giao hàng và thanh toán đơn hàng.
        </p>
        <Link className="button button-primary" href="/login">
          Đăng nhập →
        </Link>
      </div>
    );
  }

  if (loadError || !product || !selectedVariant) {
    return (
      <div className="profile-gate">
        <ErrorMessage>{loadError || "Không tìm thấy sản phẩm cần thanh toán."}</ErrorMessage>
        <Link className="button button-primary" href="/products">
          Quay lại danh sách sản phẩm →
        </Link>
      </div>
    );
  }

  if (order.orderResult) {
    return <OrderResult order={order.orderResult} status={order.onlineStatus} />;
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_0.95fr]">
      <div className="space-y-6">
        <AddressSection address={address} shipping={shipping} savedAddresses={savedAddresses} />
        <ShippingServicesSection shipping={shipping} />
        <PaymentMethodSection shipping={shipping} />
      </div>

      <OrderSummary
        product={product}
        variant={selectedVariant}
        quantity={quantity}
        onQuantityChange={setQuantity}
        subtotal={subtotal}
        shipping={shipping}
        submitting={order.submitting}
        submitError={order.submitError}
        onSubmit={() => void order.submit()}
      />
    </div>
  );
}
