import { ConflictException } from '@nestjs/common';
import { InvoicesService } from './invoices.service';

jest.mock('@nestjs/config', () => ({ ConfigService: class {} }));
jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/invoice.schema', () => ({ Invoice: class Invoice {} }));
jest.mock('../common/mail/mail.service', () => ({ MailService: class {} }));
jest.mock('../orders/order-lookup.service', () => ({
  OrderLookupService: class {},
}));
jest.mock('../store-profile/store-profile.service', () => ({
  StoreProfileService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

const query = <T>(value: T) => {
  const chain = {
    sort: () => chain,
    select: () => chain,
    lean: () => Promise.resolve(value),
  };
  return chain;
};

describe('InvoicesService', () => {
  const orderId = '507f1f77bcf86cd799439011';
  const order = {
    _id: orderId,
    userId: 'u1',
    code: 'DH1',
    paymentMethod: 'bank',
    paymentStatus: 'paid',
    status: 'delivered',
    shippingAddress: { receiver: 'A', phone: '09', detail: '1 Lê Lợi' },
    items: [{ sku: 'S', name: 'Máy', price: 100, quantity: 2 }],
    totalPrice: 200,
  };
  const invoices = {
    findOne: jest.fn(),
    findById: jest.fn(),
    create: jest.fn(),
    updateOne: jest.fn(),
  };
  const orders = { findById: jest.fn() };
  const mail = { send: jest.fn() };
  const service = new InvoicesService(
    invoices as never,
    orders as never,
    { get: () => Promise.resolve({ name: 'Shop' }) } as never,
    {
      findContacts: () => Promise.resolve([{ name: 'N', email: 'a@x.vn' }]),
    } as never,
    mail as never,
    { get: () => undefined } as never,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    orders.findById.mockResolvedValue(order);
  });

  it('issues the next number with a snapshot of the order', async () => {
    invoices.findOne
      .mockReturnValueOnce(query(null))
      .mockReturnValueOnce(query({ number: 7 }));
    invoices.create.mockImplementation((data: object) => ({
      toObject: () => data,
    }));

    const result = await service.issue(orderId, 'admin');

    expect(result).toMatchObject({
      number: 8,
      content: {
        orderCode: 'DH1',
        buyer: { email: 'a@x.vn' },
        seller: { name: 'Shop' },
        subtotal: 200,
      },
    });
  });

  it('refuses unpaid orders', async () => {
    invoices.findOne.mockReturnValue(query(null));
    orders.findById.mockResolvedValue({ ...order, paymentStatus: 'pending' });
    await expect(service.issue(orderId, 'admin')).rejects.toThrow(
      ConflictException,
    );
    expect(invoices.create).not.toHaveBeenCalled();
  });

  it('does not email a cancelled invoice', async () => {
    invoices.findById.mockReturnValue(query({ status: 'cancelled' }));
    await expect(service.send(orderId)).rejects.toThrow(ConflictException);
    expect(mail.send).not.toHaveBeenCalled();
  });
});
