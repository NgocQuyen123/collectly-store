import Link from "next/link";

/** Đơn chuyển khoản quá hạn thanh toán. */
export function PaymentExpired({ orderId }: { orderId: string }) {
  return (
    <main className="pay-page">
      <section className="pay-result">
        <div className="pay-result-icon expired" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 2.5a9.5 9.5 0 1 1 0 19 9.5 9.5 0 0 1 0-19zm0 1.5a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 3a.75.75 0 0 1 .75.75v4.94l3.03 3.03a.75.75 0 1 1-1.06 1.06l-3.25-3.25a.75.75 0 0 1-.22-.53V7.75A.75.75 0 0 1 12 7z" />
          </svg>
        </div>
        <h1>Đơn hàng đã hết hạn thanh toán.</h1>
        <p className="pay-result-lead">
          Đơn sẽ được huỷ tự động. Nếu bạn đã chuyển khoản, cửa hàng sẽ liên hệ và hoàn tiền cho bạn.
        </p>
        <div className="pay-result-actions">
          <Link className="button button-primary" href={`/tai-khoan/don-hang/${orderId}`}>
            Xem đơn hàng
          </Link>
          <Link className="button button-secondary" href="/cua-hang">
            Về Cửa Hàng
          </Link>
        </div>
      </section>
    </main>
  );
}
