import { ConflictException } from '@nestjs/common';
import {
  addressChanged,
  diffOrderItems,
  locationChanged,
  settleEditedTotal,
  sumItems,
} from './order-edit';
import type { OrderItem } from './schemas/order.schema';

const item = (sku: string, quantity: number, price = 100_000): OrderItem =>
  ({
    productId: 'p1',
    sku,
    name: `SP ${sku}`,
    price,
    quantity,
    weight: 200,
  }) as unknown as OrderItem;

describe('diffOrderItems', () => {
  it('giữ giá cũ, tính phần trừ thêm / hoàn kho và tách SKU mới', () => {
    const result = diffOrderItems(
      [item('A', 2), item('B', 3), item('C', 1)],
      [
        { productId: 'p1', sku: 'A', quantity: 3 },
        { productId: 'p1', sku: 'B', quantity: 1 },
        { productId: 'p2', sku: 'D', quantity: 2 },
      ],
    );
    expect(result.kept.map((line) => [line.sku, line.quantity])).toEqual([
      ['A', 3],
      ['B', 1],
    ]);
    expect(result.kept[0].price).toBe(100_000);
    expect(result.reserve).toEqual([
      { productId: 'p1', sku: 'A', quantity: 1, name: 'SP A' },
    ]);
    expect(result.release).toEqual([
      { productId: 'p1', sku: 'B', quantity: 2, name: 'SP B' },
      { productId: 'p1', sku: 'C', quantity: 1, name: 'SP C' },
    ]);
    expect(result.added).toEqual([{ productId: 'p2', sku: 'D', quantity: 2 }]);
    expect(result.changed).toBe(true);
  });

  it('gộp dòng trùng SKU và không đổi gì khi số lượng giữ nguyên', () => {
    const result = diffOrderItems(
      [item('A', 2)],
      [
        { productId: 'p1', sku: 'A', quantity: 1 },
        { productId: 'p1', sku: 'A', quantity: 1 },
      ],
    );
    expect(result.changed).toBe(false);
  });
});

describe('sumItems', () => {
  it('cộng tạm tính và khối lượng, thiếu khối lượng dùng mặc định', () => {
    const noWeight = { ...item('B', 1, 50_000), weight: undefined };
    expect(sumItems([item('A', 2), noWeight], 500)).toEqual({
      subtotal: 250_000,
      totalWeight: 900,
    });
  });
});

describe('address helpers', () => {
  const before = {
    receiver: 'Lan',
    phone: '0901',
    detail: '1 Lê Lợi',
    provinceId: 1,
    wardId: 10,
  };
  it('chỉ đổi số nhà: không đổi khu vực nhưng vẫn là đổi địa chỉ', () => {
    const after = { ...before, detail: '2 Lê Lợi' };
    expect(locationChanged(before, after)).toBe(false);
    expect(addressChanged(before, after)).toBe(true);
  });
  it('đổi phường: phải tính lại phí ship', () => {
    expect(locationChanged(before, { ...before, wardId: 11 })).toBe(true);
  });
});

describe('settleEditedTotal', () => {
  it('đơn chưa thanh toán được đổi tổng tự do', () => {
    expect(
      settleEditedTotal({
        oldTotal: 100,
        newTotal: 300,
        paid: false,
        receivedAmount: 0,
      }),
    ).toEqual({ refund: 0 });
  });
  it('đơn đã thanh toán giảm tổng → hoàn phần chênh lệch', () => {
    expect(
      settleEditedTotal({
        oldTotal: 1_000_000,
        newTotal: 800_000,
        paid: true,
        receivedAmount: 1_000_000,
      }),
    ).toEqual({ refund: 200_000 });
  });
  it('đơn đã thanh toán không được tăng tổng', () => {
    expect(() =>
      settleEditedTotal({
        oldTotal: 100,
        newTotal: 200,
        paid: true,
        receivedAmount: 100,
      }),
    ).toThrow(ConflictException);
  });
  it('đang có tiền chuyển khoản chưa đủ thì chặn đổi tổng', () => {
    expect(() =>
      settleEditedTotal({
        oldTotal: 100,
        newTotal: 90,
        paid: false,
        receivedAmount: 50,
      }),
    ).toThrow(ConflictException);
  });
});
