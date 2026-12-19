import { buildInvoiceContent, vatBreakdown } from './invoice-content';

describe('vatBreakdown', () => {
  it('tách thuế GTGT từ tổng tiền đã gồm thuế', () => {
    expect(vatBreakdown(1_100_000, 10)).toEqual({
      rate: 10,
      beforeTax: 1_000_000,
      amount: 100_000,
    });
    expect(vatBreakdown(1_000_000, 8)).toEqual({
      rate: 8,
      beforeTax: 925_926,
      amount: 74_074,
    });
    expect(vatBreakdown(500_000, 0)).toEqual({
      rate: 0,
      beforeTax: 500_000,
      amount: 0,
    });
  });

  it('không chọn thuế suất → hóa đơn không ghi VAT', () => {
    expect(vatBreakdown(1_000_000, null)).toBeUndefined();
  });
});

describe('buildInvoiceContent', () => {
  const order = {
    _id: 'o1',
    code: 'DH1',
    paymentMethod: 'cod' as const,
    paymentStatus: 'paid',
    status: 'delivered',
    shippingAddress: { receiver: 'Lan', phone: '0901', detail: '1 Lê Lợi' },
    items: [{ sku: 'A', name: 'Sạc', price: 550_000, quantity: 2 }],
    totalPrice: 1_100_000,
  };
  const seller = {
    name: 'Shop',
    taxCode: '',
    address: '',
    phone: '',
    email: '',
    bankAccount: '',
  };

  it('ghi VAT theo thuế suất của người bán', () => {
    expect(
      buildInvoiceContent(order, { ...seller, vatRate: 10 }, '').vat,
    ).toEqual({ rate: 10, beforeTax: 1_000_000, amount: 100_000 });
    expect(buildInvoiceContent(order, seller, '').vat).toBeUndefined();
  });
});
