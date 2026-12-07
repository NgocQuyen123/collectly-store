import { ErrorMessage } from "@/components/feedback";
import { getVariantLabel, type Product, type ProductVariant } from "@/features/products/types";
import { money } from "@/lib/format";
import type { ShippingQuote } from "../hooks/useShippingQuote";

/** Cột phải: sản phẩm, số lượng, tổng tiền và nút đặt hàng. */
export function OrderSummary({
  product,
  variant,
  quantity,
  onQuantityChange,
  subtotal,
  shipping,
  submitting,
  submitError,
  onSubmit,
}: {
  product: Product;
  variant: ProductVariant;
  quantity: number;
  onQuantityChange: (update: (current: number) => number) => void;
  subtotal: number;
  shipping: ShippingQuote;
  submitting: boolean;
  submitError: string;
  onSubmit: () => void;
}) {
  const { paymentMethod, selectedService, shippingFee, exactQuote } = shipping;

  return (
    <aside className="h-fit border border-[var(--line)] bg-white p-6">
      <span className="eyebrow">TÓM TẮT ĐƠN HÀNG</span>
      <h2 className="mt-2 text-2xl font-medium tracking-tight">{product.name}</h2>
      <p className="mt-1 text-xs text-[var(--muted)]">
        Phiên bản: {getVariantLabel(variant)} · SKU: {variant.sku}
      </p>

      <div className="mt-4 flex items-center justify-between border-y border-[var(--line)] py-3 text-sm">
        <span>Số lượng</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="h-7 w-7 border border-[#dedfd7]"
            onClick={() => onQuantityChange((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span className="w-6 text-center font-semibold">{quantity}</span>
          <button
            type="button"
            className="h-7 w-7 border border-[#dedfd7]"
            onClick={() => onQuantityChange((q) => Math.min(variant.stock, q + 1))}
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
            Phí vận chuyển {selectedService ? `(${selectedService.serviceCode})` : ""}
          </span>
          <span>{selectedService ? money.format(shippingFee) : "Chưa tính"}</span>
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
              <span>{money.format(subtotal + shippingFee)}</span>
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
        onClick={onSubmit}
        disabled={submitting || shipping.loading || !shipping.selectedServiceCode}
        className="button button-primary button-wide mt-5"
      >
        {submitting
          ? "Đang xử lý..."
          : paymentMethod === "bank"
            ? "Thanh toán Online (QR SePay) →"
            : "Đặt hàng COD (ViettelPost) →"}
      </button>
    </aside>
  );
}
