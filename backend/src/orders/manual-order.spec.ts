import { initialManualStatus, manualOrderTotals } from './manual-order';

describe('manualOrderTotals', () => {
  it('dùng phí ship tự tính khi không ghi đè', () => {
    expect(
      manualOrderTotals({
        subtotal: 1_000_000,
        discount: 50_000,
        quotedShippingFee: 30_000,
        pickup: false,
      }),
    ).toEqual({ discount: 50_000, shippingFee: 30_000, total: 980_000 });
  });

  it('ghi đè phí ship (kể cả 0) và chặn giảm giá vượt tiền hàng', () => {
    expect(
      manualOrderTotals({
        subtotal: 100_000,
        discount: 500_000,
        quotedShippingFee: 30_000,
        shippingFeeOverride: 0,
        pickup: false,
      }),
    ).toEqual({ discount: 100_000, shippingFee: 0, total: 0 });
  });

  it('nhận tại cửa hàng thì không tính phí ship', () => {
    expect(
      manualOrderTotals({
        subtotal: 200_000,
        quotedShippingFee: 30_000,
        shippingFeeOverride: 20_000,
        pickup: true,
      }).shippingFee,
    ).toBe(0);
  });
});

describe('initialManualStatus', () => {
  it('chuyển khoản chưa nhận tiền → chờ thanh toán', () => {
    expect(
      initialManualStatus({
        paymentMethod: 'bank',
        paid: false,
        confirm: true,
      }),
    ).toBe('awaiting_payment');
  });

  it('COD hoặc đã trả → theo lựa chọn xác nhận luôn', () => {
    expect(
      initialManualStatus({ paymentMethod: 'cod', paid: false, confirm: true }),
    ).toBe('confirmed');
    expect(
      initialManualStatus({
        paymentMethod: 'bank',
        paid: true,
        confirm: false,
      }),
    ).toBe('pending');
  });
});
