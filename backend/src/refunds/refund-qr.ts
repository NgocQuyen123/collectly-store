/** Mã QR chuyển khoản hoàn tiền cho khách (VietQR qua qr.sepay.vn — cùng dịch vụ với QR thanh toán đơn). */

export type RefundQrAccount = { bankName?: string; accountNumber?: string };

/**
 * Nội dung chuyển khoản hoàn tiền: `<mã đơn> HOAN` (vd `DH4DGNYXLR HOAN`) — bắt đầu bằng mã đơn như khi khách
 * thanh toán, thêm `HOAN` để phân biệt tiền ra (hoàn) với tiền vào (thanh toán) khi lọc sao kê theo đơn.
 * Không dấu, chỉ chữ + số.
 */
export function refundTransferContent(orderCode?: string): string {
  const code = (orderCode ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return code ? `${code} HOAN` : 'HOAN TIEN';
}

/**
 * Link ảnh QR điền sẵn ngân hàng, số tài khoản, số tiền và nội dung.
 * Trả `undefined` khi thiếu tài khoản nhận hoặc số tiền không hợp lệ (khi đó chuyển tay).
 */
export function buildRefundQrUrl(
  account: RefundQrAccount | undefined,
  amount: number,
  orderCode?: string,
): string | undefined {
  const bank = account?.bankName?.trim();
  const accountNumber = account?.accountNumber?.trim();
  if (!bank || !accountNumber) return undefined;
  if (!Number.isSafeInteger(amount) || amount <= 0) return undefined;
  const url = new URL('https://qr.sepay.vn/img');
  url.search = new URLSearchParams({
    acc: accountNumber,
    bank,
    amount: String(amount),
    des: refundTransferContent(orderCode),
  }).toString();
  return url.toString();
}
