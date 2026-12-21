import type { ReactNode } from "react";
import { money } from "@/lib/format";
import { moneyInWords } from "@/lib/number-to-words";

/** Nội dung hóa đơn — bản chụp do backend lập lúc phát hành. */
export type InvoiceContent = {
  orderCode: string;
  paymentMethod: "bank" | "cod";
  paidAt?: string;
  seller: {
    name: string;
    taxCode: string;
    address: string;
    phone: string;
    email: string;
    bankAccount: string;
  };
  buyer: { name: string; phone: string; address: string; email: string };
  items: { sku: string; name: string; color?: string; storage?: string; price: number; quantity: number }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  totalPrice: number;
  /** Có khi người bán chọn thuế suất GTGT lúc phát hành: tách tiền trước thuế và tiền thuế từ tổng (giá đã gồm thuế). */
  vat?: { rate: number; beforeTax: number; amount: number };
};

/** Hóa đơn đã phát hành (có số) hoặc bản nháp (chỉ có `content`). */
export type InvoiceView = {
  content: InvoiceContent;
  number?: number;
  issuedAt?: string;
  status?: "issued" | "cancelled";
  cancelReason?: string;
};

export const formatInvoiceNumber = (value: number) => String(value).padStart(7, "0");

const BLANK = "…………………………………………";

/** Một dòng "Nhãn: giá trị"; chưa có giá trị thì để dòng chấm cho ghi tay. */
function Line({ label, value }: { label: string; value?: string }) {
  return (
    <p>
      {label}: {value ? <strong>{value}</strong> : <span className="invoice-blank">{BLANK}</span>}
    </p>
  );
}

function issueDate(value: string) {
  const date = new Date(value);
  return `Ngày ${date.getDate()} tháng ${date.getMonth() + 1} năm ${date.getFullYear()}`;
}

/** Hóa đơn bán hàng (người bán, người mua, chữ ký) để xem, in hoặc lưu PDF. Dùng chung khách và quản trị. */
export function InvoiceSheet({ invoice, actions }: { invoice: InvoiceView; actions?: ReactNode }) {
  const { content } = invoice;
  const { seller, buyer } = content;
  const draft = invoice.number === undefined;
  const cancelled = invoice.status === "cancelled";
  return (
    <div className="invoice">
      <div className="invoice-actions">
        {actions}
        {!draft && (
          <button type="button" className="button button-primary" onClick={() => window.print()}>
            In / Lưu PDF
          </button>
        )}
      </div>
      <article className="invoice-sheet">
        {draft && <p className="invoice-stamp">BẢN NHÁP — CHƯA PHÁT HÀNH</p>}
        {cancelled && <p className="invoice-stamp">HÓA ĐƠN ĐÃ HUỶ — {invoice.cancelReason}</p>}
        <header className="invoice-title">
          <h1>HÓA ĐƠN BÁN HÀNG</h1>
          {invoice.issuedAt && <p>{issueDate(invoice.issuedAt)}</p>}
          <p>
            Số: <strong>{invoice.number ? formatInvoiceNumber(invoice.number) : "—"}</strong> · Mã đơn:{" "}
            {content.orderCode}
          </p>
        </header>

        <section className="invoice-party" aria-label="Người bán">
          <Line label="Đơn vị bán hàng" value={seller.name} />
          <Line label="Mã số thuế" value={seller.taxCode} />
          <Line label="Địa chỉ" value={seller.address} />
          <Line label="Điện thoại" value={seller.phone} />
          <Line label="Email" value={seller.email} />
          <Line label="Số tài khoản" value={seller.bankAccount} />
        </section>

        <section className="invoice-party" aria-label="Người mua">
          <Line label="Họ tên người mua hàng" value={buyer.name} />
          <Line label="Tên đơn vị" />
          <Line label="Mã số thuế" />
          <Line label="Địa chỉ" value={buyer.address} />
          <Line label="Điện thoại" value={buyer.phone} />
          <Line label="Email" value={buyer.email} />
          <Line
            label="Hình thức thanh toán"
            value={content.paymentMethod === "cod" ? "Tiền mặt khi nhận hàng (COD)" : "Chuyển khoản"}
          />
        </section>

        <table>
          <thead>
            <tr>
              <th>STT</th>
              <th>Tên hàng hóa, dịch vụ</th>
              <th>Đơn vị tính</th>
              <th>Số lượng</th>
              <th>Đơn giá</th>
              <th>Thành tiền</th>
            </tr>
          </thead>
          <tbody>
            {content.items.map((item, index) => (
              <tr key={item.sku}>
                <td>{index + 1}</td>
                <td>
                  {item.name}
                  <div className="invoice-note">{[item.sku, item.color, item.storage].filter(Boolean).join(" · ")}</div>
                </td>
                <td>Cái</td>
                <td>{item.quantity}</td>
                <td>{money.format(item.price)}</td>
                <td>{money.format(item.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th colSpan={5}>Cộng tiền hàng</th>
              <td>{money.format(content.subtotal)}</td>
            </tr>
            {content.discount > 0 && (
              <tr>
                <th colSpan={5}>Giảm giá {content.couponCode ? `(${content.couponCode})` : ""}</th>
                <td>−{money.format(content.discount)}</td>
              </tr>
            )}
            <tr>
              <th colSpan={5}>Phí vận chuyển</th>
              <td>{money.format(content.shippingFee)}</td>
            </tr>
            {content.vat && (
              <>
                <tr>
                  <th colSpan={5}>Tiền trước thuế GTGT</th>
                  <td>{money.format(content.vat.beforeTax)}</td>
                </tr>
                <tr>
                  <th colSpan={5}>Thuế GTGT ({content.vat.rate}%)</th>
                  <td>{money.format(content.vat.amount)}</td>
                </tr>
              </>
            )}
            <tr className="invoice-total">
              <th colSpan={5}>Tổng cộng tiền thanh toán</th>
              <td>{money.format(content.totalPrice)}</td>
            </tr>
          </tfoot>
        </table>
        <p>
          Số tiền viết bằng chữ: <em>{moneyInWords(content.totalPrice)}.</em>
        </p>

        <div className="invoice-sign">
          {["Người mua hàng", "Người bán hàng"].map((role) => (
            <div key={role}>
              <strong>{role}</strong>
              <p className="invoice-note">(Ký, ghi rõ họ tên)</p>
            </div>
          ))}
        </div>

        <p className="invoice-note">
          {content.vat ? `Giá đã bao gồm thuế GTGT ${content.vat.rate}%.` : "Giá đã bao gồm thuế."} Chứng từ này xác
          nhận giao dịch mua hàng, không phải hóa đơn điện tử đã đăng ký với cơ quan thuế.
        </p>
      </article>
    </div>
  );
}
