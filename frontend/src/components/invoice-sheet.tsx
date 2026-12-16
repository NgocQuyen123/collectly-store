import { formatDateTime, money } from "@/lib/format";

/** Dữ liệu cần để in hóa đơn (khớp với đơn hàng trả về từ API). */
export type InvoiceData = {
  _id: string;
  code?: string;
  createdAt: string;
  paidAt?: string;
  paymentMethod: "bank" | "cod";
  items: { sku: string; name: string; color?: string; storage?: string; price: number; quantity: number }[];
  shippingAddress: { receiver: string; phone: string; detail: string; wardName?: string; provinceName?: string };
  subtotal?: number;
  discount: number;
  couponCode?: string;
  shippingFee?: number;
  totalPrice: number;
};

/** Hóa đơn bán hàng để xem, in hoặc lưu PDF từ trình duyệt. Dùng chung cho trang khách và quản trị. */
export function InvoiceSheet({ invoice }: { invoice: InvoiceData }) {
  const code = invoice.code ?? invoice._id.slice(-6).toUpperCase();
  const address = invoice.shippingAddress;
  return (
    <div className="invoice">
      <div className="invoice-actions">
        <button type="button" className="button button-primary" onClick={() => window.print()}>
          In / Lưu PDF
        </button>
      </div>
      <article className="invoice-sheet">
        <header className="invoice-head">
          <div>
            <strong>Collectly Store</strong>
            <h1>Hóa đơn bán hàng</h1>
          </div>
          <dl>
            <dt>Mã đơn</dt>
            <dd>{code}</dd>
            <dt>Ngày đặt</dt>
            <dd>{formatDateTime(invoice.createdAt)}</dd>
            {invoice.paidAt && (
              <>
                <dt>Ngày thanh toán</dt>
                <dd>{formatDateTime(invoice.paidAt)}</dd>
              </>
            )}
            <dt>Hình thức</dt>
            <dd>{invoice.paymentMethod === "cod" ? "Thanh toán khi nhận hàng" : "Chuyển khoản"}</dd>
          </dl>
        </header>
        <p>
          <strong>Khách hàng:</strong> {address.receiver} · {address.phone}
          <br />
          {[address.detail, address.wardName, address.provinceName].filter(Boolean).join(", ")}
        </p>
        <table>
          <thead>
            <tr>
              <th>Sản phẩm</th>
              <th>SL</th>
              <th>Đơn giá</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items.map((item) => (
              <tr key={item.sku}>
                <td>
                  {item.name}
                  <div className="invoice-note">{[item.sku, item.color, item.storage].filter(Boolean).join(" · ")}</div>
                </td>
                <td>{item.quantity}</td>
                <td>{money.format(item.price)}</td>
                <td>{money.format(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={3}>Tạm tính</th>
              <td>{money.format(invoice.subtotal ?? 0)}</td>
            </tr>
            {invoice.discount > 0 && (
              <tr>
                <th colSpan={3}>Giảm giá {invoice.couponCode ? `(${invoice.couponCode})` : ""}</th>
                <td>−{money.format(invoice.discount)}</td>
              </tr>
            )}
            <tr>
              <th colSpan={3}>Phí vận chuyển</th>
              <td>{money.format(invoice.shippingFee ?? 0)}</td>
            </tr>
            <tr className="invoice-total">
              <th colSpan={3}>Tổng cộng (đã gồm VAT)</th>
              <td>{money.format(invoice.totalPrice)}</td>
            </tr>
          </tfoot>
        </table>
        <p className="invoice-note">
          Chứng từ này xác nhận giao dịch mua hàng tại Collectly Store, không thay thế hóa đơn điện tử theo quy định
          thuế.
        </p>
      </article>
    </div>
  );
}
