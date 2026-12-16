import { emailLayout, escapeHtml } from '../common/mail/email-layout';
import type { MailMessage } from '../common/mail/mail.service';

const money = (value: number) => `${value.toLocaleString('vi-VN')}đ`;

type OrderEmailInput = {
  code: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  discount: number;
  shippingFee: number;
  totalPrice: number;
  paymentMethod: 'bank' | 'cod';
};

/** Email xác nhận đặt hàng (UC14 bước 9). */
export function orderPlacedEmail(
  to: string,
  order: OrderEmailInput,
  link: string,
): MailMessage {
  const rows = order.items
    .map(
      (item) =>
        `<tr><td style="padding:6px 0">${escapeHtml(item.name)} × ${item.quantity}</td><td style="text-align:right">${money(item.price * item.quantity)}</td></tr>`,
    )
    .join('');
  const payment =
    order.paymentMethod === 'cod'
      ? 'Thanh toán khi nhận hàng (COD)'
      : 'Chuyển khoản ngân hàng';
  return {
    to,
    subject: `Xác nhận đơn hàng ${order.code}`,
    text: `Cảm ơn bạn đã đặt hàng tại Collectly Store. Mã đơn ${order.code}, tổng thanh toán ${money(order.totalPrice)} (${payment}). Theo dõi đơn: ${link}`,
    html: emailLayout(
      `Đơn hàng ${order.code} đã được ghi nhận`,
      `<p>Cảm ơn bạn đã mua sắm tại Collectly Store.</p><table style="width:100%;border-collapse:collapse">${rows}
<tr><td style="padding-top:12px;color:#6e6e73">Tạm tính</td><td style="text-align:right;padding-top:12px">${money(order.subtotal)}</td></tr>
<tr><td style="color:#6e6e73">Giảm giá</td><td style="text-align:right">-${money(order.discount)}</td></tr>
<tr><td style="color:#6e6e73">Phí vận chuyển</td><td style="text-align:right">${money(order.shippingFee)}</td></tr>
<tr><td style="font-weight:600;padding-top:8px">Tổng cộng</td><td style="text-align:right;font-weight:600;padding-top:8px">${money(order.totalPrice)}</td></tr></table>
<p>Phương thức thanh toán: ${payment}</p><p><a href="${escapeHtml(link)}" style="color:#0066cc">Xem chi tiết đơn hàng</a></p>`,
    ),
  };
}

/** Email báo thay đổi trạng thái đơn (UC17). */
export function orderStatusEmail(
  to: string,
  code: string,
  title: string,
  body: string,
  link: string,
): MailMessage {
  return {
    to,
    subject: `${title} — đơn ${code}`,
    text: `${body} Xem đơn: ${link}`,
    html: emailLayout(
      title,
      `<p>${escapeHtml(body)}</p><p><a href="${escapeHtml(link)}" style="color:#0066cc">Xem chi tiết đơn hàng ${escapeHtml(code)}</a></p>`,
    ),
  };
}
