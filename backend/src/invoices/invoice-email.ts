import { emailLayout, escapeHtml } from '../common/mail/email-layout';
import { formatInvoiceNumber, type InvoiceContent } from './invoice-content';
import { moneyInWords } from './money-in-words';

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

const date = (value: Date) =>
  new Date(value).toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
  });

/** Email gửi khách: đủ nội dung hóa đơn đã phát hành + link xem / in trên web. */
export function buildInvoiceEmail(
  invoice: { number: number; issuedAt: Date; content: InvoiceContent },
  url: string,
) {
  const { content } = invoice;
  const number = formatInvoiceNumber(invoice.number);
  const party = (rows: [string, string][]) =>
    rows
      .filter(([, value]) => value)
      .map(([label, value]) => `${label}: <b>${escapeHtml(value)}</b>`)
      .join('<br>');
  const cell = 'style="padding:6px;border-bottom:1px solid #e8e8ed"';
  const rows = content.items
    .map(
      (item, index) =>
        `<tr><td ${cell}>${index + 1}</td><td ${cell}>${escapeHtml(item.name)}</td><td ${cell} align="right">${item.quantity}</td><td ${cell} align="right">${money(item.price)}</td><td ${cell} align="right">${money(item.price * item.quantity)}</td></tr>`,
    )
    .join('');
  const totals: [string, string][] = [
    ['Cộng tiền hàng', money(content.subtotal)],
    ...(content.discount > 0
      ? [['Giảm giá', `-${money(content.discount)}`] as [string, string]]
      : []),
    ['Phí vận chuyển', money(content.shippingFee)],
    ...(content.vat
      ? ([
          ['Tiền trước thuế GTGT', money(content.vat.beforeTax)],
          [`Thuế GTGT (${content.vat.rate}%)`, money(content.vat.amount)],
        ] as [string, string][])
      : []),
    ['Tổng cộng tiền thanh toán', money(content.totalPrice)],
  ];
  const { seller, buyer } = content;
  const html = emailLayout(
    `Hóa đơn bán hàng số ${number}`,
    `<p>Ngày lập: ${date(invoice.issuedAt)} · Mã đơn: ${escapeHtml(content.orderCode)}</p>
<p>${party([
      ['Đơn vị bán hàng', seller.name],
      ['Mã số thuế', seller.taxCode],
      ['Địa chỉ', seller.address],
      ['Điện thoại', seller.phone],
    ])}</p>
<p>${party([
      ['Người mua hàng', buyer.name],
      ['Địa chỉ', buyer.address],
      ['Điện thoại', buyer.phone],
    ])}</p>
<table style="width:100%;border-collapse:collapse;font-size:13px"><tr><th ${cell}>STT</th><th ${cell} align="left">Hàng hóa</th><th ${cell}>SL</th><th ${cell}>Đơn giá</th><th ${cell}>Thành tiền</th></tr>${rows}${totals
      .map(
        ([label, value]) =>
          `<tr><td ${cell} colspan="4" align="right">${label}</td><td ${cell} align="right">${value}</td></tr>`,
      )
      .join('')}</table>
<p>Số tiền viết bằng chữ: <i>${moneyInWords(content.totalPrice)}.</i></p>
<p><a href="${escapeHtml(url)}">Xem và in hóa đơn</a></p>`,
  );
  return {
    subject: `Hóa đơn số ${number} - đơn hàng ${content.orderCode}`,
    text: `Hóa đơn số ${number} cho đơn ${content.orderCode}, tổng thanh toán ${money(content.totalPrice)}. Xem và in: ${url}`,
    html,
  };
}
