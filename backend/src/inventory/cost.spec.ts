import { crossedLowStock, weightedAverageCost } from './cost';

describe('weightedAverageCost', () => {
  it('chưa có giá vốn hoặc hết hàng → lấy giá nhập mới', () => {
    expect(weightedAverageCost(10, undefined, 5, 1_000_000)).toBe(1_000_000);
    expect(weightedAverageCost(0, 900_000, 5, 1_000_000)).toBe(1_000_000);
    expect(weightedAverageCost(-2, 900_000, 5, 1_000_000)).toBe(1_000_000);
  });

  it('bình quân theo số lượng và làm tròn tới đồng', () => {
    // (10 × 900.000 + 5 × 1.200.000) / 15 = 1.000.000
    expect(weightedAverageCost(10, 900_000, 5, 1_200_000)).toBe(1_000_000);
    expect(weightedAverageCost(1, 100, 2, 101)).toBe(101);
  });
});

describe('crossedLowStock', () => {
  it('chỉ báo khi vừa vượt xuống ngưỡng', () => {
    expect(crossedLowStock(6, 5, 5)).toBe(true);
    expect(crossedLowStock(5, 4, 5)).toBe(false);
    expect(crossedLowStock(10, 8, 5)).toBe(false);
  });
});
