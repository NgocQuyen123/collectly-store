jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('../refunds/refunds.service', () => ({ RefundsService: class {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./customer-orders.service', () => ({
  CustomerOrdersService: class {},
}));
jest.mock('./order-edit-planner.service', () => ({
  OrderEditPlannerService: class {},
}));
jest.mock('./order-notifier.service', () => ({
  OrderNotifierService: class {},
}));
jest.mock('./order-waybill.service', () => ({
  OrderWaybillService: class {},
}));

import { ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import { OrderEditingService } from './order-editing.service';

const orderId = new Types.ObjectId();
const order = {
  _id: orderId,
  userId: new Types.ObjectId(),
  code: 'DH9',
  status: 'confirmed',
  paymentStatus: 'paid',
  totalPrice: 1_000_000,
  stockReserved: true,
  items: [{ sku: 'B', price: 900_000, quantity: 1, costPrice: 600_000 }],
  updatedAt: new Date('2026-12-01T00:00:00Z'),
};
const plan = {
  set: { totalPrice: 900_000 },
  unset: {},
  items: [],
  reserve: [{ productId: 'p', sku: 'B', quantity: 1, name: 'B' }],
  release: [{ productId: 'p', sku: 'A', quantity: 1, name: 'A' }],
  changes: ['sản phẩm'],
  subtotal: 900_000,
  discount: 0,
  shippingFee: 0,
  oldTotal: 1_000_000,
  total: 900_000,
  refund: 100_000,
  cancelWaybill: false,
};

function setup(updated: unknown) {
  const orders = {
    findOne: jest.fn(() => ({ lean: () => Promise.resolve(order) })),
    findOneAndUpdate: jest.fn(() => ({ lean: () => Promise.resolve(updated) })),
  };
  const inventory = {
    reserveForOrder: jest.fn(() => Promise.resolve()),
    releaseForOrder: jest.fn(() => Promise.resolve()),
  };
  const refunds = { createRequest: jest.fn(() => Promise.resolve({})) };
  const service = new OrderEditingService(
    orders as never,
    { plan: jest.fn(() => Promise.resolve(plan)) } as never,
    inventory as never,
    { cancel: jest.fn() } as never,
    refunds as never,
    { notify: jest.fn(() => Promise.resolve()) } as never,
    {
      findContacts: jest.fn(() => Promise.resolve([{ name: 'NV Hà' }])),
    } as never,
    { detail: jest.fn() } as never,
  );
  return { service, orders, inventory, refunds };
}

describe('OrderEditingService.editByAdmin', () => {
  it('trừ thêm kho, ghi đơn có điều kiện, hoàn kho phần bớt và tạo yêu cầu hoàn tiền', async () => {
    const { service, orders, inventory, refunds } = setup({
      ...order,
      ...plan.set,
    });
    const result = await service.editByAdmin(orderId.toString(), {}, 'a1');
    expect(result.order.items[0]).not.toHaveProperty('costPrice');
    expect(inventory.reserveForOrder).toHaveBeenCalledWith(
      plan.reserve,
      'DH9',
      'Sửa đơn: thêm hàng',
    );
    expect(orders.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ _id: orderId, updatedAt: order.updatedAt }),
      expect.anything(),
      { new: true },
    );
    expect(inventory.releaseForOrder).toHaveBeenCalledWith(
      plan.release,
      'DH9',
      'order_cancel',
      'Sửa đơn: bớt hàng',
    );
    expect(refunds.createRequest).toHaveBeenCalledWith(
      expect.objectContaining({ amount: 100_000, source: 'adjustment' }),
    );
  });

  it('đơn vừa bị đổi bởi người khác → hoàn lại phần kho đã trừ thêm', async () => {
    const { service, inventory, refunds } = setup(null);
    await expect(
      service.editByAdmin(orderId.toString(), {}, 'a1'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(inventory.releaseForOrder).toHaveBeenCalledWith(
      plan.reserve,
      'DH9',
      'order_cancel',
      'Hoàn tác sửa đơn',
    );
    expect(refunds.createRequest).not.toHaveBeenCalled();
  });
});
