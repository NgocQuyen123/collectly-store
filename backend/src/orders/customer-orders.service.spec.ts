import { BadRequestException } from '@nestjs/common';
import { CustomerOrdersService } from './customer-orders.service';

jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../cart/cart.service', () => ({ CartService: class {} }));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));
jest.mock('./order-cancellation.service', () => ({
  OrderCancellationService: class {},
}));

describe('CustomerOrdersService.reorder', () => {
  const order = {
    items: [
      { productId: 'p1', sku: 'A', quantity: 2, name: 'Còn hàng' },
      { productId: 'p2', sku: 'B', quantity: 1, name: 'Hết hàng' },
    ],
  };
  const orders = {
    findOne: () => ({ select: () => ({ lean: () => Promise.resolve(order) }) }),
  };
  const cart = { addItem: jest.fn() };
  const service = new CustomerOrdersService(
    orders as never,
    {} as never,
    cart as never,
    {} as never,
  );
  const id = '507f1f77bcf86cd799439011';

  beforeEach(() => jest.clearAllMocks());

  it('adds available lines and reports skipped ones', async () => {
    cart.addItem
      .mockResolvedValueOnce({ notice: 'Chỉ còn 1' })
      .mockRejectedValueOnce(new BadRequestException('Hết hàng'));

    await expect(service.reorder(id, id)).resolves.toEqual({
      added: 1,
      skipped: ['Hết hàng'],
      limited: ['Còn hàng'],
    });
  });

  it('does not swallow unexpected errors', async () => {
    cart.addItem.mockRejectedValue(new Error('db down'));
    await expect(service.reorder(id, id)).rejects.toThrow('db down');
  });
});
