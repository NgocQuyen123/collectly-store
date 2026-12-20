import { buildRefundQrUrl, refundTransferContent } from './refund-qr';

describe('refundTransferContent', () => {
  it('ghi kèm mã đơn viết hoa, bỏ ký tự đặc biệt', () => {
    expect(refundTransferContent('dhggsrpi92')).toBe('DHGGSRPI92 HOAN');
    expect(refundTransferContent('DH-12 34')).toBe('DH1234 HOAN');
  });

  it('không có mã đơn thì dùng nội dung chung', () => {
    expect(refundTransferContent(undefined)).toBe('HOAN TIEN');
    expect(refundTransferContent('---')).toBe('HOAN TIEN');
  });
});

describe('buildRefundQrUrl', () => {
  const account = { bankName: 'Vietcombank', accountNumber: '0388294567' };

  it('điền sẵn tài khoản, số tiền và nội dung có mã đơn', () => {
    const url = new URL(buildRefundQrUrl(account, 63000, 'DHGGSRPI92') ?? '');

    expect(url.origin + url.pathname).toBe('https://qr.sepay.vn/img');
    expect(url.searchParams.get('acc')).toBe('0388294567');
    expect(url.searchParams.get('bank')).toBe('Vietcombank');
    expect(url.searchParams.get('amount')).toBe('63000');
    expect(url.searchParams.get('des')).toBe('DHGGSRPI92 HOAN');
  });

  it('thiếu ngân hàng hoặc số tài khoản thì không tạo QR', () => {
    expect(buildRefundQrUrl(undefined, 63000, 'A')).toBeUndefined();
    expect(buildRefundQrUrl({ bankName: ' ' }, 63000, 'A')).toBeUndefined();
    expect(
      buildRefundQrUrl({ bankName: 'ACB', accountNumber: '' }, 63000, 'A'),
    ).toBeUndefined();
  });

  it('số tiền không phải số nguyên dương thì không tạo QR', () => {
    expect(buildRefundQrUrl(account, 0, 'A')).toBeUndefined();
    expect(buildRefundQrUrl(account, 1000.5, 'A')).toBeUndefined();
    expect(buildRefundQrUrl(account, -1, 'A')).toBeUndefined();
  });
});
