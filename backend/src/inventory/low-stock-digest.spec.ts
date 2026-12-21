import { buildLowStockDigest } from './low-stock-digest';

describe('buildLowStockDigest', () => {
  const items = [
    { name: 'iPhone 18', sku: 'IP18', stock: 0 },
    { name: 'iPhone 17', sku: 'IP17', stock: 4 },
  ];

  it('liệt kê từng phiên bản và phân biệt hết hàng / còn ít', () => {
    const digest = buildLowStockDigest(items, 2, 5);
    expect(digest.title).toBe('Tồn kho thấp: 2 phiên bản');
    expect(digest.text).toContain('iPhone 18 (IP18) — hết hàng');
    expect(digest.text).toContain('iPhone 17 (IP17) — còn 4');
    expect(digest.body).toContain('2 phiên bản có tồn kho ≤ 5');
  });

  it('ghi số phiên bản còn lại khi danh sách bị cắt bớt', () => {
    const digest = buildLowStockDigest(items, 7, 5);
    expect(digest.text).toContain('…và 5 phiên bản khác.');
  });

  it('escape tên sản phẩm trong HTML', () => {
    const digest = buildLowStockDigest(
      [{ name: '<b>x</b>', sku: 'A', stock: 1 }],
      1,
      5,
    );
    expect(digest.html).not.toContain('<b>x</b>');
    expect(digest.html).toContain('&lt;b&gt;x&lt;/b&gt;');
  });
});
