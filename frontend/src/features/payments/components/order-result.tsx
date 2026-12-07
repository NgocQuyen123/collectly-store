import Link from "next/link";
import type { OnlinePayment } from "@/features/payments/api";
import { money } from "@/lib/format";
import type { OnlinePaymentStatus } from "../hooks/useOrderSubmission";

/** Màn sau khi tạo đơn: QR SePay (đơn chuyển khoản) hoặc xác nhận COD. */
export function OrderResult({ order, status }: { order: OnlinePayment; status: OnlinePaymentStatus }) {
  return (
    <div className="mx-auto max-w-2xl border border-[var(--line)] bg-white p-8">
      <span className="eyebrow">
        {order.paymentMethod === "bank" ? "THANH TOÁN ONLINE (SEPAY QR)" : "ĐẶT HÀNG COD (VIETTELPOST)"}
      </span>
      <h1 className="mt-2 text-3xl font-medium tracking-tight">Mã đơn hàng: {order.code}</h1>

      {order.paymentMethod === "bank" ? (
        <BankPaymentStatus order={order} status={status} />
      ) : (
        <CodConfirmation order={order} />
      )}

      <div className="mt-6 space-y-2 border-t border-[var(--line)] pt-4 text-sm">
        <div className="flex justify-between">
          <span className="text-[var(--muted)]">Tiền hàng</span>
          <span>{money.format(order.subtotal)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--muted)]">
            Phí vận chuyển ({order.shipping?.serviceName || order.shipping?.serviceCode || "ViettelPost"})
          </span>
          <span>{money.format(order.shippingFee)}</span>
        </div>
        {order.paymentMethod === "cod" ? (
          <div className="flex justify-between font-semibold">
            <span>Tiền thu hộ COD (MONEY_COLLECTION)</span>
            <span>{money.format(order.codAmount)}</span>
          </div>
        ) : (
          <div className="flex justify-between text-base font-semibold">
            <span>Tổng thanh toán online</span>
            <span>{money.format(order.amount)}</span>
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

function BankPaymentStatus({ order, status }: { order: OnlinePayment; status: OnlinePaymentStatus }) {
  return (
    <div className="mt-6 space-y-5">
      {status === "paid" ? (
        <p className="feedback feedback-success">
          Thanh toán thành công! Đơn hàng đã được ghi nhận (bao gồm tiền hàng và phí vận chuyển).
        </p>
      ) : status === "expired" ? (
        <p className="feedback feedback-error">Mã QR thanh toán đã hết hạn. Vui lòng tạo lại giao dịch mới.</p>
      ) : (
        <p className="feedback">
          Vui lòng quét mã QR bên dưới để thanh toán đúng số tiền <strong>{money.format(order.amount)}</strong> (đã cộng
          phí vận chuyển). Hệ thống tự động kiểm tra trạng thái…
        </p>
      )}

      {order.qrUrl && status === "pending" && (
        <div className="flex flex-col items-center gap-4 border border-[var(--line)] bg-[var(--paper)] p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={order.qrUrl}
            alt={`QR thanh toán đơn ${order.code}`}
            className="h-64 w-64 border border-[var(--line)] bg-white p-2"
          />
          <div className="text-center text-xs text-[#5d6259]">
            <div>
              Ngân hàng: <strong>{order.bank}</strong> · STK: <strong>{order.accountNumber}</strong>
            </div>
            <div className="mt-1">
              Nội dung chuyển khoản: <strong>{order.code}</strong>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CodConfirmation({ order }: { order: OnlinePayment }) {
  return (
    <div className="mt-6">
      <p className="feedback feedback-success">
        Đơn hàng COD đã được tạo thành công. Theo quy tắc ViettelPost, tiền hàng{" "}
        <strong>{money.format(order.codAmount)}</strong> sẽ được thu hộ khi giao hàng; phí vận chuyển là{" "}
        <strong>{money.format(order.shippingFee)}</strong>.
      </p>
    </div>
  );
}
