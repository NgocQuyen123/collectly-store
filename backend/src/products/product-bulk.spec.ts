import { adjustPrice, copySku, summarizeVariants } from './product-bulk';

describe('adjustPrice', () => {
  it('giảm/tăng theo % và làm tròn tới 1.000đ', () => {
    expect(adjustPrice(19_990_000, -10)).toBe(17_991_000);
    expect(adjustPrice(1_234_567, 10)).toBe(1_358_000);
    expect(adjustPrice(500, -90)).toBe(0);
  });
});

describe('copySku', () => {
  it('thêm hậu tố, trùng thì đánh số tiếp', () => {
    expect(copySku('IP15', new Set())).toBe('IP15-COPY');
    expect(copySku('IP15', new Set(['IP15-COPY', 'IP15-COPY2']))).toBe(
      'IP15-COPY3',
    );
  });
});

describe('summarizeVariants', () => {
  it('tính khoảng giá, tổng tồn, số phiên bản sắp hết', () => {
    expect(
      summarizeVariants(
        [
          { price: 100, stock: 0 },
          { price: 300, stock: 3 },
          { price: 200, stock: 20 },
        ],
        5,
      ),
    ).toEqual({
      minPrice: 100,
      maxPrice: 300,
      totalStock: 23,
      variantCount: 3,
      outOfStock: false,
      lowStockVariants: 1,
    });
  });
});
