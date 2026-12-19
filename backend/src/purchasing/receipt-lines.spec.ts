import { buildReceiptLines, nextReceiptCode } from './receipt-lines';

const product = {
  _id: 'p1',
  name: 'iPhone 16',
  variants: [
    { sku: 'IP16-128', color: { name: 'Đen' }, options: { storage: '128GB' } },
    { sku: 'IP16-256', color: { name: 'Trắng' } },
  ],
};

describe('buildReceiptLines', () => {
  it('tính thành tiền, tổng số lượng và nhãn phiên bản', () => {
    const result = buildReceiptLines(
      [
        { productId: 'p1', sku: 'IP16-128', quantity: 3, unitCost: 15_000_000 },
        { productId: 'p1', sku: 'IP16-256', quantity: 2, unitCost: 18_000_000 },
      ],
      [product],
    );
    expect(result.totalQuantity).toBe(5);
    expect(result.totalCost).toBe(81_000_000);
    expect(result.items[0].variantLabel).toBe('Đen · 128GB');
    expect(result.items[1].lineTotal).toBe(36_000_000);
  });

  it('từ chối SKU lặp, SKU không có, sản phẩm không có', () => {
    const line = { productId: 'p1', sku: 'IP16-128', quantity: 1, unitCost: 1 };
    expect(() => buildReceiptLines([line, line], [product])).toThrow('bị lặp');
    expect(() => buildReceiptLines([{ ...line, sku: 'X' }], [product])).toThrow(
      'không có phiên bản',
    );
    expect(() =>
      buildReceiptLines([{ ...line, productId: 'p2' }], [product]),
    ).toThrow('Không tìm thấy');
  });
});

describe('nextReceiptCode', () => {
  it('tăng số thứ tự, giữ 6 chữ số', () => {
    expect(nextReceiptCode(undefined)).toBe('PN000001');
    expect(nextReceiptCode('PN000041')).toBe('PN000042');
    expect(nextReceiptCode('lạ')).toBe('PN000001');
  });
});
