import { ConflictException } from '@nestjs/common';
jest.mock('./order-fulfillment.service', () => ({
  OrderFulfillmentService: class {},
}));
jest.mock('./order-deletion.service', () => ({
  OrderDeletionService: class {},
}));

import { OrderBulkService } from './order-bulk.service';
import type { OrderDeletionService } from './order-deletion.service';
import type { OrderFulfillmentService } from './order-fulfillment.service';

describe('OrderBulkService', () => {
  const confirm = jest.fn();
  const cancel = jest.fn();
  const remove = jest.fn();
  const service = new OrderBulkService(
    { confirm, cancel } as unknown as OrderFulfillmentService,
    { remove } as unknown as OrderDeletionService,
  );

  beforeEach(() => jest.resetAllMocks());

  it('đơn lỗi không chặn đơn khác và trả lý do lỗi', async () => {
    confirm
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new ConflictException('Đơn chưa thanh toán'))
      .mockResolvedValueOnce({});
    const result = await service.confirmMany(['a', 'b', 'c'], 'staff');
    expect(result.succeeded).toBe(2);
    expect(result.results[1]).toEqual({
      id: 'b',
      ok: false,
      error: 'Đơn chưa thanh toán',
    });
  });

  it('bỏ id trùng và truyền lý do huỷ cho từng đơn', async () => {
    cancel.mockResolvedValue({});
    const result = await service.cancelMany(['a', 'a', 'b'], 'Hết hàng', 'u1');
    expect(cancel).toHaveBeenCalledTimes(2);
    expect(cancel).toHaveBeenCalledWith('a', { reason: 'Hết hàng' }, 'u1');
    expect(result.succeeded).toBe(2);
  });

  it('xoá hàng loạt: đơn không đủ điều kiện báo lỗi riêng', async () => {
    remove
      .mockResolvedValueOnce({})
      .mockRejectedValueOnce(new ConflictException('Đơn đã nhận tiền'));
    const result = await service.deleteMany(['a', 'b']);
    expect(result.succeeded).toBe(1);
    expect(result.results[1]).toEqual({
      id: 'b',
      ok: false,
      error: 'Đơn đã nhận tiền',
    });
  });
});
