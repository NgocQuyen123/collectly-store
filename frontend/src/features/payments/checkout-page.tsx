"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { getProvinces, getWards, type Province, type Ward } from "@/features/locations/api";
import {
  createOnlinePayment,
  getOnlinePaymentStatus,
  type OnlinePayment,
  type PaymentMethod,
} from "@/features/payments/api";
import { getProduct } from "@/features/products/api";
import { getVariantLabel, type Product } from "@/features/products/types";
import {
  calculateShippingPriceByIds,
  calculateShippingPrices,
  type ShippingFeeQuote,
  type ShippingResolvedAddress,
  type ShippingServiceOption,
} from "@/features/shipping/api";
import { getProfile } from "@/features/users/api";
import type { UserAddress } from "@/features/users/types";

const money = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

export function CheckoutPage() {
  const searchParams = useSearchParams();
  const productId = searchParams.get("productId") ?? "";
  const sku = searchParams.get("sku") ?? "";
  const initialQty = Math.max(
    1,
    Number.parseInt(searchParams.get("quantity") || "1", 10) || 1,
  );

  const [hasToken, setHasToken] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(initialQty);
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);

  const [provinces, setProvinces] = useState<Province[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loadingWards, setLoadingWards] = useState(false);

  const [receiver, setReceiver] = useState("");
  const [phone, setPhone] = useState("");
  const [selectedProvinceId, setSelectedProvinceId] = useState<number | "">("");
  const [selectedWardId, setSelectedWardId] = useState<number | "">("");
  const [streetAddress, setStreetAddress] = useState("");
  const [productWeight, setProductWeight] = useState(500);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("bank");
  const [services, setServices] = useState<ShippingServiceOption[]>([]);
  const [selectedServiceCode, setSelectedServiceCode] = useState("");
  const [resolvedAddress, setResolvedAddress] =
    useState<ShippingResolvedAddress | null>(null);
  const [exactQuote, setExactQuote] = useState<ShippingFeeQuote | null>(null);
  const [shippingLoading, setShippingLoading] = useState(false);
  const [shippingError, setShippingError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [orderResult, setOrderResult] = useState<OnlinePayment | null>(null);
  const [onlineStatus, setOnlineStatus] = useState<
    "pending" | "paid" | "expired" | "not_found"
  >("pending");

  useEffect(() => {
    let active = true;
    const token =
      typeof window !== "undefined"
        ? localStorage.getItem("collectly-token")
        : null;

    if (!token) {
      Promise.resolve().then(() => {
        if (!active) return;
        setHasToken(false);
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    if (!productId) {
      Promise.resolve().then(() => {
        if (!active) return;
        setLoadError("Vui lòng chọn sản phẩm trước khi thanh toán.");
        setLoading(false);
      });
      return () => {
        active = false;
      };
    }

    Promise.all([getProduct(productId), getProfile(), getProvinces()])
      .then(([loadedProduct, profile, loadedProvinces]) => {
        if (!active) return;
        setProduct(loadedProduct);
        setProvinces(loadedProvinces);
        setReceiver((prev) => prev || profile.name || "");
        setPhone((prev) => prev || profile.phone || "");
        const addresses = profile.addresses ?? [];
        setSavedAddresses(addresses);
        const defaultAddress =
          addresses.find((item) => item.isDefault) ?? addresses[0];
        if (defaultAddress) {
          setReceiver((prev) => prev || defaultAddress.receiver);
          setPhone((prev) => prev || defaultAddress.phone);
          setStreetAddress((prev) => prev || defaultAddress.detail);
        }
      })
      .catch((error: Error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [productId]);

  useEffect(() => {
    if (!orderResult || orderResult.paymentMethod !== "bank") return;
    if (onlineStatus === "paid" || onlineStatus === "expired") return;

    const timer = window.setInterval(() => {
      getOnlinePaymentStatus(orderResult.code)
        .then((res) => setOnlineStatus(res.status))
        .catch(() => undefined);
    }, 3000);

    return () => window.clearInterval(timer);
  }, [orderResult, onlineStatus]);

  const selectedVariant = product
    ? product.variants.find((variant) => variant.sku === sku) ??
      product.variants.find((variant) => variant.stock > 0) ??
      product.variants[0]
    : null;

  const subtotal = selectedVariant ? selectedVariant.price * quantity : 0;
  const selectedProvince = provinces.find(
    (item) => item.provinceId === selectedProvinceId,
  );
  const selectedWard = wards.find((item) => item.wardId === selectedWardId);
  const selectedService = services.find(
    (item) => item.serviceCode === selectedServiceCode,
  );

  const effectiveDistrictId =
    selectedWard?.districtId ?? resolvedAddress?.districtId ?? undefined;
  const effectiveProvinceId =
    (typeof selectedProvinceId === "number" ? selectedProvinceId : undefined) ??
    resolvedAddress?.provinceId ??
    undefined;
  const effectiveWardId =
    (typeof selectedWardId === "number" ? selectedWardId : undefined) ??
    resolvedAddress?.wardId ??
    undefined;

  const fullAddressDetail = [
    streetAddress.trim(),
    selectedWard?.wardName,
    selectedProvince?.provinceName,
  ]
    .filter(Boolean)
    .join(", ");

  const shippingFee =
    exactQuote?.moneyTotal ?? selectedService?.fee ?? 0;
  const totalPayOnline = subtotal + shippingFee;

  async function handleProvinceChange(rawValue: string) {
    const nextId = rawValue ? Number(rawValue) : "";
    setSelectedProvinceId(nextId);
    setSelectedWardId("");
    setWards([]);
    setServices([]);
    setSelectedServiceCode("");
    setResolvedAddress(null);
    setExactQuote(null);
    setShippingError("");

    if (typeof nextId === "number") {
      setLoadingWards(true);
      try {
        const list = await getWards(nextId);
        setWards(list);
      } catch (error) {
        setShippingError(
          error instanceof Error
            ? error.message
            : "Không tải được danh sách phường/xã.",
        );
      } finally {
        setLoadingWards(false);
      }
    }
  }

  async function refreshQuoteForOption(
    nextMethod: PaymentMethod,
    nextServiceCode: string,
    currentServices: ShippingServiceOption[],
    currentResolved: ShippingResolvedAddress | null,
  ) {
    const targetProvince =
      (typeof selectedProvinceId === "number"
        ? selectedProvinceId
        : undefined) ?? currentResolved?.provinceId ?? undefined;
    const targetDistrict =
      selectedWard?.districtId ?? currentResolved?.districtId ?? undefined;
    const targetWard =
      (typeof selectedWardId === "number" ? selectedWardId : undefined) ??
      currentResolved?.wardId ??
      undefined;
    const moneyCollection = nextMethod === "cod" ? subtotal : 0;

    if (
      targetProvince &&
      targetDistrict &&
      targetWard &&
      nextServiceCode
    ) {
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
      const estimate = await calculateShippingPrices({
        receiverAddress: fullAddressDetail,
        receiverProvince:
          typeof selectedProvinceId === "number"
            ? selectedProvinceId
            : undefined,
        productType: "HH",
        productWeight,
        productPrice: subtotal,
        moneyCollection,
        type: 1,
      });
      setServices(estimate.services);
      setResolvedAddress(estimate.receiverAddress);
      const matched =
        estimate.services.find((item) => item.serviceCode === nextServiceCode) ??
        currentServices[0];
      if (matched) setSelectedServiceCode(matched.serviceCode);
      setExactQuote(null);
    }
  }

  async function handleFetchShipping() {
    if (!fullAddressDetail) {
      setShippingError(
        "Vui lòng chọn Tỉnh/TP, Phường/Xã hoặc nhập địa chỉ nhận hàng.",
      );
      return;
    }

    setShippingLoading(true);
    setShippingError("");
    setExactQuote(null);

    try {
      const moneyCollection = paymentMethod === "cod" ? subtotal : 0;
      const estimate = await calculateShippingPrices({
        receiverAddress: fullAddressDetail,
        receiverProvince:
          typeof selectedProvinceId === "number"
            ? selectedProvinceId
            : undefined,
        productType: "HH",
        productWeight,
        productPrice: subtotal,
        moneyCollection,
        type: 1,
      });

      setServices(estimate.services);
      setResolvedAddress(estimate.receiverAddress);
      if (estimate.services.length === 0) {
        setSelectedServiceCode("");
        setShippingError(
          "Không tìm thấy dịch vụ ViettelPost phù hợp cho địa chỉ này.",
        );
        return;
      }

      const cheapest = [...estimate.services].sort((a, b) => a.fee - b.fee)[0];
      setSelectedServiceCode(cheapest.serviceCode);
    } catch (error) {
      setServices([]);
      setSelectedServiceCode("");
      setShippingError(
        error instanceof Error
          ? error.message
          : "Không thể tính giá cước vận chuyển.",
      );
    } finally {
      setShippingLoading(false);
    }
  }

  async function handlePaymentMethodChange(nextMethod: PaymentMethod) {
    setPaymentMethod(nextMethod);
    if (!selectedServiceCode && !fullAddressDetail) return;
    setShippingLoading(true);
    setShippingError("");
    try {
      await refreshQuoteForOption(
        nextMethod,
        selectedServiceCode,
        services,
        resolvedAddress,
      );
    } catch (error) {
      setShippingError(
        error instanceof Error
          ? error.message
          : "Không thể cập nhật giá cước theo phương thức thanh toán.",
      );
    } finally {
      setShippingLoading(false);
    }
  }

  async function handleSelectService(serviceCode: string) {
    setSelectedServiceCode(serviceCode);
    setExactQuote(null);
    if (
      effectiveProvinceId &&
      effectiveDistrictId &&
      effectiveWardId
    ) {
      setShippingLoading(true);
      setShippingError("");
      try {
        await refreshQuoteForOption(
          paymentMethod,
          serviceCode,
          services,
          resolvedAddress,
        );
      } catch (error) {
        setShippingError(
          error instanceof Error
            ? error.message
            : "Không thể tính lại cước cho dịch vụ đã chọn.",
        );
      } finally {
        setShippingLoading(false);
      }
    }
  }

  async function handleSubmitOrder() {
    if (!product || !selectedVariant) return;
    if (!receiver.trim() || !phone.trim() || !fullAddressDetail) {
      setSubmitError("Vui lòng nhập đầy đủ người nhận, số điện thoại và địa chỉ.");
      return;
    }
    if (!selectedServiceCode) {
      setSubmitError(
        "Vui lòng bấm 'Tính giá cước' và chọn dịch vụ vận chuyển trước khi thanh toán.",
      );
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    try {
      const canUseIds = Boolean(
        effectiveProvinceId && effectiveDistrictId && effectiveWardId,
      );
      const response = await createOnlinePayment({
        items: [
          {
            productId: product._id,
            sku: selectedVariant.sku,
            quantity,
          },
        ],
        shippingAddress: {
          receiver: receiver.trim(),
          phone: phone.trim(),
          detail: fullAddressDetail,
          provinceId: effectiveProvinceId,
          provinceName: selectedProvince?.provinceName,
          districtId: effectiveDistrictId,
          wardId: effectiveWardId,
          wardName: selectedWard?.wardName,
        },
        paymentMethod,
        shipping: {
          mode: canUseIds ? "ids" : "nlp",
          orderService: selectedServiceCode,
          serviceName: selectedService?.serviceName,
          receiverProvince: effectiveProvinceId,
          receiverDistrict: effectiveDistrictId,
          receiverWard: effectiveWardId,
          productWeight,
          productType: "HH",
          nationalType: 1,
        },
        source: "web-checkout",
      });
      setOrderResult(response);
      setOnlineStatus("pending");
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Không thể tạo đơn thanh toán.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingMessage />;

  if (!hasToken) {
    return (
      <div className="profile-gate">
        <span className="eyebrow">THANH TOÁN</span>
        <h1 className="mt-2 text-3xl font-medium tracking-tight">
          Đăng nhập để tiếp tục
        </h1>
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
        <ErrorMessage>
          {loadError || "Không tìm thấy sản phẩm cần thanh toán."}
        </ErrorMessage>
        <Link className="button button-primary" href="/products">
          Quay lại danh sách sản phẩm →
        </Link>
      </div>
    );
  }

  if (orderResult) {
    return (
      <div className="mx-auto max-w-2xl border border-[var(--line)] bg-white p-8">
        <span className="eyebrow">
          {orderResult.paymentMethod === "bank"
            ? "THANH TOÁN ONLINE (SEPAY QR)"
            : "ĐẶT HÀNG COD (VIETTELPOST)"}
        </span>
        <h1 className="mt-2 text-3xl font-medium tracking-tight">
          Mã đơn hàng: {orderResult.code}
        </h1>

        {orderResult.paymentMethod === "bank" ? (
          <div className="mt-6 space-y-5">
            {onlineStatus === "paid" ? (
              <p className="feedback feedback-success">
                Thanh toán thành công! Đơn hàng đã được ghi nhận (bao gồm tiền hàng và phí vận chuyển).
              </p>
            ) : onlineStatus === "expired" ? (
              <p className="feedback feedback-error">
                Mã QR thanh toán đã hết hạn. Vui lòng tạo lại giao dịch mới.
              </p>
            ) : (
              <p className="feedback">
                Vui lòng quét mã QR bên dưới để thanh toán đúng số tiền{" "}
                <strong>{money.format(orderResult.amount)}</strong> (đã cộng phí vận chuyển). Hệ thống tự động kiểm tra trạng thái…
              </p>
            )}

            {orderResult.qrUrl && onlineStatus === "pending" && (
              <div className="flex flex-col items-center gap-4 border border-[var(--line)] bg-[var(--paper)] p-6">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={orderResult.qrUrl}
                  alt={`QR thanh toán đơn ${orderResult.code}`}
                  className="h-64 w-64 border border-[var(--line)] bg-white p-2"
                />
                <div className="text-center text-xs text-[#5d6259]">
                  <div>
                    Ngân hàng: <strong>{orderResult.bank}</strong> · STK:{" "}
                    <strong>{orderResult.accountNumber}</strong>
                  </div>
                  <div className="mt-1">
                    Nội dung chuyển khoản: <strong>{orderResult.code}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6">
            <p className="feedback feedback-success">
              Đơn hàng COD đã được tạo thành công. Theo quy tắc ViettelPost, tiền hàng{" "}
              <strong>{money.format(orderResult.codAmount)}</strong> sẽ được thu hộ khi giao hàng; phí vận chuyển là{" "}
              <strong>{money.format(orderResult.shippingFee)}</strong>.
            </p>
          </div>
        )}

        <div className="mt-6 space-y-2 border-t border-[var(--line)] pt-4 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">Tiền hàng</span>
            <span>{money.format(orderResult.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Phí vận chuyển ({orderResult.shipping?.serviceName || orderResult.shipping?.serviceCode || "ViettelPost"})
            </span>
            <span>{money.format(orderResult.shippingFee)}</span>
          </div>
          {orderResult.paymentMethod === "cod" ? (
            <div className="flex justify-between font-semibold">
              <span>Tiền thu hộ COD (MONEY_COLLECTION)</span>
              <span>{money.format(orderResult.codAmount)}</span>
            </div>
          ) : (
            <div className="flex justify-between text-base font-semibold">
              <span>Tổng thanh toán online</span>
              <span>{money.format(orderResult.amount)}</span>
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="button button-primary" href="/products">
            Tiếp tục mua sắm →
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.25fr_0.95fr]">
      <div className="space-y-6">
        <div className="border border-[var(--line)] bg-white p-6">
          <span className="eyebrow">1. ĐỊA CHỈ GIAO HÀNG</span>
          <h2 className="mt-2 text-2xl font-medium tracking-tight">
            Thông tin người nhận & khu vực
          </h2>

          {savedAddresses.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-[#5d6259]">
                Địa chỉ đã lưu:
              </p>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr, idx) => (
                  <button
                    type="button"
                    key={`${addr.phone}-${idx}`}
                    onClick={() => {
                      setReceiver(addr.receiver);
                      setPhone(addr.phone);
                      setStreetAddress(addr.detail);
                    }}
                    className="border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs hover:border-[#8fa35c]"
                  >
                    {addr.receiver} · {addr.detail}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#5d6259]">
              Họ tên người nhận
              <input
                value={receiver}
                onChange={(event) => setReceiver(event.target.value)}
                placeholder="Nguyễn Văn A"
                className="mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5d6259]">
              Số điện thoại
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="09xx xxx xxx"
                className="mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c]"
              />
            </label>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-[#5d6259]">
              Tỉnh / Thành phố (ViettelPost v3)
              <select
                value={selectedProvinceId}
                onChange={(event) => void handleProvinceChange(event.target.value)}
                className="mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c]"
              >
                <option value="">-- Chọn Tỉnh/TP --</option>
                {provinces.map((province) => (
                  <option key={province.provinceId} value={province.provinceId}>
                    {province.provinceName}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-xs font-semibold text-[#5d6259]">
              Phường / Xã (ViettelPost v3)
              <select
                value={selectedWardId}
                disabled={!selectedProvinceId || loadingWards}
                onChange={(event) => {
                  const nextWard = event.target.value
                    ? Number(event.target.value)
                    : "";
                  setSelectedWardId(nextWard);
                  setServices([]);
                  setSelectedServiceCode("");
                  setExactQuote(null);
                }}
                className="mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c] disabled:bg-[#f5f5f2]"
              >
                <option value="">
                  {loadingWards ? "Đang tải phường/xã..." : "-- Chọn Phường/Xã --"}
                </option>
                {wards.map((ward) => (
                  <option key={ward.wardId} value={ward.wardId}>
                    {ward.wardName}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_140px]">
            <label className="block text-xs font-semibold text-[#5d6259]">
              Số nhà, tên đường / địa chỉ chi tiết
              <input
                value={streetAddress}
                onChange={(event) => {
                  setStreetAddress(event.target.value);
                  setServices([]);
                  setSelectedServiceCode("");
                  setExactQuote(null);
                }}
                placeholder="VD: Số 12 Nguyễn Trãi"
                className="mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c]"
              />
            </label>
            <label className="block text-xs font-semibold text-[#5d6259]">
              Khối lượng (gram)
              <input
                type="number"
                min={50}
                step={50}
                value={productWeight}
                onChange={(event) =>
                  setProductWeight(Math.max(50, Number(event.target.value) || 50))
                }
                className="mt-2 block h-11 w-full border border-[#dedfd7] bg-white px-3 text-sm font-normal outline-none focus:border-[#8fa35c]"
              />
            </label>
          </div>

          {fullAddressDetail && (
            <p className="mt-3 text-xs text-[var(--muted)]">
              Địa chỉ gửi tra cứu cước: <strong>{fullAddressDetail}</strong>
            </p>
          )}

          <div className="mt-4">
            <button
              type="button"
              onClick={() => void handleFetchShipping()}
              disabled={shippingLoading}
              className="button button-small"
            >
              {shippingLoading
                ? "Đang tính giá cước..."
                : "Lấy dịch vụ & tính giá cước ViettelPost"}
            </button>
          </div>
        </div>

        <div className="border border-[var(--line)] bg-white p-6">
          <span className="eyebrow">2. DỊCH VỤ VẬN CHUYỂN VIETTELPOST</span>
          <h2 className="mt-2 text-2xl font-medium tracking-tight">
            Chọn gói giao hàng
          </h2>

          {shippingError && (
            <div className="mt-3">
              <ErrorMessage>{shippingError}</ErrorMessage>
            </div>
          )}

          {services.length === 0 ? (
            <p className="muted mt-3">
              Nhấn nút &ldquo;Lấy dịch vụ &amp; tính giá cước ViettelPost&rdquo; ở trên để hiển thị các gói giao hàng và cước phí.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {services.map((service) => {
                const active = service.serviceCode === selectedServiceCode;
                return (
                  <label
                    key={service.serviceCode}
                    className={`flex cursor-pointer items-start justify-between gap-4 border p-4 transition-colors ${
                      active
                        ? "border-[#57722f] bg-[#edf5e0]"
                        : "border-[var(--line)] bg-white hover:bg-[var(--paper)]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="shippingService"
                        checked={active}
                        onChange={() => void handleSelectService(service.serviceCode)}
                        className="mt-1"
                      />
                      <div>
                        <div className="text-sm font-semibold">
                          {service.serviceName}{" "}
                          <span className="text-xs font-normal text-[var(--muted)]">
                            ({service.serviceCode})
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-[var(--muted)]">
                          Thời gian dự kiến: {service.estimatedTime || "Theo ViettelPost"}
                        </div>
                      </div>
                    </div>
                    <strong className="text-sm">
                      {money.format(
                        active && exactQuote ? exactQuote.moneyTotal : service.fee,
                      )}
                    </strong>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        <div className="border border-[var(--line)] bg-white p-6">
          <span className="eyebrow">3. PHƯƠNG THỨC THANH TOÁN</span>
          <h2 className="mt-2 text-2xl font-medium tracking-tight">
            Chọn cách thanh toán
          </h2>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label
              className={`cursor-pointer border p-4 ${
                paymentMethod === "bank"
                  ? "border-[#57722f] bg-[#edf5e0]"
                  : "border-[var(--line)]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "bank"}
                  onChange={() => void handlePaymentMethodChange("bank")}
                />
                <span>Thanh toán Online (QR SePay)</span>
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">
                Cộng cả tiền hàng và cước vận chuyển ngay khi quét QR; ViettelPost thu hộ 0đ.
              </p>
            </label>

            <label
              className={`cursor-pointer border p-4 ${
                paymentMethod === "cod"
                  ? "border-[#57722f] bg-[#edf5e0]"
                  : "border-[var(--line)]"
              }`}
            >
              <div className="flex items-center gap-2 font-semibold">
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cod"}
                  onChange={() => void handlePaymentMethodChange("cod")}
                />
                <span>Thanh toán khi nhận hàng (COD)</span>
              </div>
              <p className="mt-2 text-xs text-[var(--muted)]">
                Theo chuẩn ViettelPost: không tạo QR online; truyền MONEY_COLLECTION = tiền hàng để tính cước và phụ phí thu hộ.
              </p>
            </label>
          </div>
        </div>
      </div>

      <aside className="h-fit border border-[var(--line)] bg-white p-6">
        <span className="eyebrow">TÓM TẮT ĐƠN HÀNG</span>
        <h2 className="mt-2 text-2xl font-medium tracking-tight">
          {product.name}
        </h2>
        <p className="mt-1 text-xs text-[var(--muted)]">
          Phiên bản: {getVariantLabel(selectedVariant)} · SKU: {selectedVariant.sku}
        </p>

        <div className="mt-4 flex items-center justify-between border-y border-[var(--line)] py-3 text-sm">
          <span>Số lượng</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="h-7 w-7 border border-[#dedfd7]"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              −
            </button>
            <span className="w-6 text-center font-semibold">{quantity}</span>
            <button
              type="button"
              className="h-7 w-7 border border-[#dedfd7]"
              onClick={() =>
                setQuantity((q) => Math.min(selectedVariant.stock, q + 1))
              }
            >
              +
            </button>
          </div>
        </div>

        <div className="mt-4 space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">Tiền hàng</span>
            <span>{money.format(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--muted)]">
              Phí vận chuyển{" "}
              {selectedService ? `(${selectedService.serviceCode})` : ""}
            </span>
            <span>
              {selectedService ? money.format(shippingFee) : "Chưa tính"}
            </span>
          </div>
          {paymentMethod === "cod" && exactQuote && exactQuote.moneyCollectionFee > 0 && (
            <div className="flex justify-between text-xs text-[var(--muted)]">
              <span>Trong đó phụ phí thu hộ COD</span>
              <span>{money.format(exactQuote.moneyCollectionFee)}</span>
            </div>
          )}

          <div className="border-t border-[var(--line)] pt-3">
            {paymentMethod === "bank" ? (
              <div className="flex justify-between text-base font-semibold">
                <span>Tổng thanh toán online</span>
                <span>{money.format(totalPayOnline)}</span>
              </div>
            ) : (
              <div className="space-y-1">
                <div className="flex justify-between text-base font-semibold">
                  <span>Tiền thu hộ COD (tiền hàng)</span>
                  <span>{money.format(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-[var(--muted)]">
                  <span>Cước vận chuyển ViettelPost</span>
                  <span>{money.format(shippingFee)}</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {submitError && (
          <div className="mt-4">
            <ErrorMessage>{submitError}</ErrorMessage>
          </div>
        )}

        <button
          type="button"
          onClick={() => void handleSubmitOrder()}
          disabled={submitting || shippingLoading || !selectedServiceCode}
          className="button button-primary button-wide mt-5"
        >
          {submitting
            ? "Đang xử lý..."
            : paymentMethod === "bank"
              ? "Thanh toán Online (QR SePay) →"
              : "Đặt hàng COD (ViettelPost) →"}
        </button>
      </aside>
    </div>
  );
}
