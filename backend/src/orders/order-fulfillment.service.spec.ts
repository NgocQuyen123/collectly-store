jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));
jest.mock('../shipping/shipments.service', () => ({
  ShipmentsService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./order-cancellation.service', () => ({
  OrderCancellationService: class {},
}));
jest.mock('./order-notifier.service', () => ({
  OrderNotifierService: class {},
}));
jest.mock('./order-transitions.service', () => ({
  OrderTransitionsService: class {},
}));

import { ConflictException } from '@nestjs/common';
import { OrderFulfillmentService } from './order-fulfillment.service';

type FakeOrder = {
  _id: string;
  code: string;
  status: string;
  deliveryMethod: string;
  paymentMethod: string;
  paymentStatus: string;
  totalPrice: number;
};

function setup(order: FakeOrder) {
  const moved = {
    ...order,
    status: 'delivered',
    toObject: () => ({ ...order, status: 'delivered' }),
  };
  const transitions = {
    findOrThrow: jest.fn(() => Promise.resolve(order)),
    moveOrThrow: jest.fn(() => Promise.resolve(moved)),
  };
  const notifier = { notify: jest.fn(() => Promise.resolve()) };
  const service = new OrderFulfillmentService(
    transitions as never,
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    notifier as never,
    {
      findContacts: jest.fn(() => Promise.resolve([{ name: 'Thu ngân' }])),
    } as never,
  );
  return { service, transitions, notifier };
}

const pickupOrder = (patch: Partial<FakeOrder> = {}): FakeOrder => ({
  _id: 'o1',
  code: 'DH1',
  status: 'confirmed',
  deliveryMethod: 'pickup',
  paymentMethod: 'cod',
  paymentStatus: 'pending',
  totalPrice: 500_000,
  ...patch,
});

describe('OrderFulfillmentService — đơn nhận tại cửa hàng', () => {
  it('giao tại quầy: chuyển thẳng "Đã xác nhận" → "Đã giao" và ghi nhận đã thu tiền COD', async () => {
    const { service, transitions } = setup(pickupOrder());
    await service.changeStatus('o1', { status: 'delivered' }, 'staff1');
    expect(transitions.moveOrThrow).toHaveBeenCalledTimes(1);
    const [, to, options] = transitions.moveOrThrow.mock
      .calls[0] as unknown as [
      string,
      string,
      {
        from: string[];
        where: Record<string, unknown>;
        set: Record<string, unknown>;
      },
    ];
    expect(to).toBe('delivered');
    expect(options.from).toEqual(['confirmed']);
    expect(options.where).toEqual({ deliveryMethod: 'pickup' });
    expect(options.set).toMatchObject({
      paymentStatus: 'paid',
      receivedAmount: 500_000,
    });
  });

  it('đơn đã trả tiền thì không ghi đè thời điểm thanh toán', async () => {
    const { service, transitions } = setup(
      pickupOrder({ paymentStatus: 'paid', paymentMethod: 'bank' }),
    );
    await service.updateShippingStatus('o1', { status: 'delivered' }, 'staff1');
    const [, , options] = transitions.moveOrThrow.mock.calls[0] as unknown as [
      string,
      string,
      { set: Record<string, unknown> },
    ];
    expect(options.set.paymentStatus).toBeUndefined();
    expect(options.set.paidAt).toBeUndefined();
  });

  it('không cho chuyển đơn nhận tại cửa hàng sang "Đang giao"', async () => {
    const { service, transitions } = setup(pickupOrder());
    await expect(
      service.changeStatus('o1', { status: 'shipping' }, 'staff1'),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(
      service.updateShippingStatus('o1', { status: 'shipping' }, 'staff1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(transitions.moveOrThrow).not.toHaveBeenCalled();
  });
});
