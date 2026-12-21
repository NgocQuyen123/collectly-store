jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));

import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Model } from 'mongoose';
import type { RefundsService } from '../refunds/refunds.service';
import { OrderDeletionService } from './order-deletion.service';
import type { OrderDocument } from './schemas/order.schema';

const ID = '507f1f77bcf86cd799439011';

function setup(
  order: Record<string, unknown> | null,
  refunded = 0,
  deletedCount = 1,
) {
  const deleteOne = jest.fn(() => ({
    exec: () => Promise.resolve({ deletedCount }),
  }));
  const orders = {
    findById: jest.fn(() => ({
      select: () => ({ lean: () => Promise.resolve(order) }),
    })),
    deleteOne,
  } as unknown as Model<OrderDocument>;
  const refunds = {
    totalForOrder: jest.fn(() => Promise.resolve(refunded)),
  } as unknown as RefundsService;
  return { service: new OrderDeletionService(orders, refunds), deleteOne };
}

const cancelled = {
  _id: ID,
  code: 'DH001',
  status: 'cancelled',
  paymentStatus: 'pending',
  receivedAmount: 0,
};

describe('OrderDeletionService', () => {
  it('xoá được đơn đã huỷ chưa thu tiền, điều kiện nằm trong lệnh xoá', async () => {
    const { service, deleteOne } = setup(cancelled);
    await expect(service.remove(ID)).resolves.toEqual({
      id: ID,
      code: 'DH001',
    });
    expect(deleteOne).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'cancelled' }),
    );
  });

  it('id sai hoặc không có đơn → 404', async () => {
    await expect(setup(cancelled).service.remove('abc')).rejects.toThrow(
      NotFoundException,
    );
    await expect(setup(null).service.remove(ID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it.each(['pending', 'confirmed', 'delivered', 'returned'])(
    'không xoá đơn đang ở trạng thái %s',
    async (status) => {
      const { service, deleteOne } = setup({ ...cancelled, status });
      await expect(service.remove(ID)).rejects.toThrow(ConflictException);
      expect(deleteOne).not.toHaveBeenCalled();
    },
  );

  it('không xoá đơn đã thanh toán hoặc đã nhận tiền', async () => {
    await expect(
      setup({ ...cancelled, paymentStatus: 'paid' }).service.remove(ID),
    ).rejects.toThrow(ConflictException);
    await expect(
      setup({ ...cancelled, receivedAmount: 500_000 }).service.remove(ID),
    ).rejects.toThrow(ConflictException);
  });

  it('không xoá đơn đã có khoản hoàn tiền', async () => {
    const { service, deleteOne } = setup(cancelled, 100_000);
    await expect(service.remove(ID)).rejects.toThrow(ConflictException);
    expect(deleteOne).not.toHaveBeenCalled();
  });

  it('đơn vừa đổi trạng thái giữa chừng (deletedCount 0) → 409', async () => {
    await expect(setup(cancelled, 0, 0).service.remove(ID)).rejects.toThrow(
      ConflictException,
    );
  });
});
