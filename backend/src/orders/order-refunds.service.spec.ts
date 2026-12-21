jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./order-transitions.service', () => ({
  OrderTransitionsService: class {},
}));

import { BadRequestException } from '@nestjs/common';
import { OrderRefundsService } from './order-refunds.service';

describe('OrderRefundsService.create', () => {
  const order = {
    _id: 'o1',
    code: 'DH1',
    userId: 'u1',
    paymentMethod: 'bank' as const,
    paymentStatus: 'paid',
    totalPrice: 500_000,
    receivedAmount: 500_000,
  };
  const refunds = {
    totalForOrder: jest.fn(),
    createRequest: jest.fn((input: object) => Promise.resolve(input)),
  };
  const service = new OrderRefundsService(
    { findOrThrow: jest.fn(() => Promise.resolve(order)) } as never,
    refunds as never,
    {
      findContacts: jest.fn(() => Promise.resolve([{ name: 'Kế toán' }])),
    } as never,
  );

  beforeEach(() => jest.clearAllMocks());

  it('tạo khoản hoàn một phần trong giới hạn còn lại', async () => {
    refunds.totalForOrder.mockResolvedValue(100_000);
    await expect(
      service.create('o1', { amount: 400_000, reason: 'Bồi thường' }, 'a1'),
    ).resolves.toMatchObject({
      amount: 400_000,
      source: 'manual',
      createdBy: 'Kế toán',
    });
  });

  it('từ chối hoàn vượt số đã trả trừ đi các khoản đã hoàn', async () => {
    refunds.totalForOrder.mockResolvedValue(100_000);
    await expect(
      service.create('o1', { amount: 400_001, reason: 'x' }, 'a1'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(refunds.createRequest).not.toHaveBeenCalled();
  });
});
