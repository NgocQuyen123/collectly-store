import { NotFoundException } from '@nestjs/common';
import { CodReconciliationService } from './cod-reconciliation.service';

const lean = <T>(value: T) => ({ lean: () => Promise.resolve(value) });

jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

describe('CodReconciliationService', () => {
  const orders = {
    findOneAndUpdate: jest.fn(),
    findOne: jest.fn(),
    updateOne: jest.fn(),
  };
  const users = {
    findContacts: jest.fn().mockResolvedValue([{ name: 'Admin' }]),
  };
  const service = new CodReconciliationService(orders as never, users as never);

  beforeEach(() => jest.clearAllMocks());

  it('counts matched, mismatched and failed rows', async () => {
    orders.findOneAndUpdate
      .mockReturnValueOnce(lean({ totalPrice: 100 }))
      .mockReturnValueOnce(lean({ totalPrice: 100 }))
      .mockReturnValueOnce(lean(null));
    orders.findOne.mockReturnValue({
      select: () => lean({ paymentMethod: 'bank', status: 'delivered' }),
    });

    const result = await service.record(
      {
        rows: [
          { key: 'A', amount: 100 },
          { key: 'B', amount: 90 },
          { key: 'C', amount: 100 },
        ],
      },
      'admin-id',
    );

    expect(result).toEqual({
      matched: 1,
      mismatched: 1,
      failed: [{ key: 'C', reason: 'Không phải đơn COD' }],
    });
  });

  it('rejects undo on an order without a remittance', async () => {
    orders.updateOne.mockResolvedValue({ modifiedCount: 0 });
    await expect(service.undo('507f1f77bcf86cd799439011')).rejects.toThrow(
      NotFoundException,
    );
  });
});
