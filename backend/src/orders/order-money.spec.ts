import { paidAmount, refundableAmount } from './order-money';

describe('order-money', () => {
  it('chuyển khoản: lấy số đã nhận (kể cả chuyển thừa)', () => {
    expect(
      paidAmount({
        paymentMethod: 'bank',
        paymentStatus: 'paid',
        totalPrice: 100,
        receivedAmount: 120,
      }),
    ).toBe(120);
    expect(
      paidAmount({
        paymentMethod: 'bank',
        paymentStatus: 'pending',
        totalPrice: 100,
        receivedAmount: 0,
      }),
    ).toBe(0);
  });

  it('COD: chỉ tính khi đã thu tiền', () => {
    expect(
      paidAmount({
        paymentMethod: 'cod',
        paymentStatus: 'paid',
        totalPrice: 90,
      }),
    ).toBe(90);
    expect(
      paidAmount({
        paymentMethod: 'cod',
        paymentStatus: 'pending',
        totalPrice: 90,
      }),
    ).toBe(0);
  });

  it('không hoàn vượt số đã trả', () => {
    expect(refundableAmount(100, 30)).toBe(70);
    expect(refundableAmount(100, 130)).toBe(0);
  });
});
