"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ErrorMessage, LoadingMessage } from "@/components/feedback";
import { money } from "@/lib/format";
import { OrderPlaced } from "./components/order-placed";
import { PaymentExpired } from "./components/payment-expired";
import { PaymentQr } from "./components/payment-qr";
import { TransferDetails } from "./components/transfer-details";
import { usePaymentSession } from "./hooks/usePaymentSession";

const STEPS = [
  { title: "Mở ứng dụng ngân hàng", text: "Hoặc ví điện tử có hỗ trợ quét VietQR." },
  { title: "Quét mã QR", text: "Số tiền và nội dung được điền sẵn. Không quét được thì nhập thông tin bên cạnh." },
  { title: "Xác nhận chuyển khoản", text: "Trang tự chuyển sang “Thanh toán thành công” khi nhận được tiền." },
];

/** Quét mã VietQR để thanh toán đơn (UC15 bước 7–9, thanh toán lại từ chi tiết đơn). */
export function PaymentPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const { payment, error, status, secondsLeft, received, remaining } = usePaymentSession(orderId);
  const orderHref = `/tai-khoan/don-hang/${orderId}`;

  if (error)
    return (
      <main className="pay-page">
        <div className="pay-shell pay-message">
          <ErrorMessage>{error}</ErrorMessage>
          <Link className="text-link" href={orderHref}>
            Xem chi tiết đơn hàng ›
          </Link>
        </div>
      </main>
    );
  if (!payment)
    return (
      <main className="pay-page">
        <div className="pay-shell pay-message">
          <LoadingMessage label="Đang tạo mã thanh toán…" />
        </div>
      </main>
    );
  if (status === "paid") return <OrderPlaced result={payment} paid />;
  if (status === "expired") return <PaymentExpired orderId={orderId} />;

  return (
    <main className="pay-page">
      <div className="pay-shell">
        <header className="pay-header">
          <p className="pay-eyebrow">Đơn hàng {payment.code}</p>
          <h1>Quét mã để thanh toán.</h1>
          <p className="pay-lead">
            Dùng ứng dụng ngân hàng quét mã VietQR bên dưới. Trang sẽ tự cập nhật khi Apple nhận được tiền.
          </p>
        </header>

        {status === "partial" && (
          <p className="pay-notice" role="status">
            Đã nhận {money.format(received)} cho đơn này, còn thiếu <strong>{money.format(remaining)}</strong>. Vui lòng
            chuyển thêm đúng số còn thiếu với cùng nội dung chuyển khoản (mã QR bên dưới đã cập nhật).
          </p>
        )}

        <section className="pay-card" aria-label="Thông tin thanh toán">
          <PaymentQr qrUrl={payment.qrUrl} code={payment.code} secondsLeft={secondsLeft} />
          <TransferDetails
            amount={payment.amount}
            bank={payment.bank}
            accountNumber={payment.accountNumber}
            code={payment.code}
          />
        </section>

        <ol className="pay-steps">
          {STEPS.map((step, index) => (
            <li key={step.title}>
              <span className="pay-step-number">{index + 1}</span>
              <strong>{step.title}</strong>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>

        <nav className="pay-links" aria-label="Liên kết đơn hàng">
          <Link href={orderHref}>Xem chi tiết đơn hàng ›</Link>
          <Link href="/cua-hang">Tiếp tục mua sắm ›</Link>
        </nav>
      </div>
    </main>
  );
}
