import Link from "next/link";
import { money } from "@/lib/format";
import type { PaymentResponse } from "../types";

/** Màn hình đặt hàng thành công (COD hoặc đã chuyển khoản). */
export function OrderPlaced({ result, paid }: { result: Pick<PaymentResponse, "orderId" | "code" | "amount">; paid?: boolean }) {
  return (
    <main className="pay-page">
      <section className="pay-result">
        <div className="pay-result-icon success" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M9.55 17.2a1 1 0 0 1-.72-.3l-4.1-4.1a1 1 0 1 1 1.42-1.42l3.4 3.4 8.3-8.3a1 1 0 1 1 1.42 1.42l-9 9a1 1 0 0 1-.72.3z" />
          </svg>
        </div>
        <h1>{paid ? "Thanh toán thành công." : "Đặt hàng thành công."}</h1>
        <p className="pay-result-lead">
          Cảm ơn bạn đã mua sắm tại Collectly. Chúng tôi đã gửi email xác nhận và sẽ thông báo khi đơn được giao cho đơn
          vị vận chuyển.
        </p>
        <dl className="pay-result-summary">
          <div>
            <dt>Mã đơn hàng</dt>
            <dd>{result.code}</dd>
          </div>
          <div>
            <dt>{paid ? "Đã thanh toán" : "Tổng cộng"}</dt>
            <dd>{money.format(result.amount)}</dd>
          </div>
        </dl>
        <div className="pay-result-actions">
          <Link className="button button-primary" href={`/tai-khoan/don-hang/${result.orderId}`}>
            Xem đơn hàng
          </Link>
          <Link className="button button-secondary" href="/cua-hang">
            Tiếp tục mua sắm
          </Link>
        </div>
      </section>
    </main>
  );
}
