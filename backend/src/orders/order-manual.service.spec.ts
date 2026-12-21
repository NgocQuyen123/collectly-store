jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('../notifications/notifications.service', () => ({
  NotificationsService: class {},
}));
jest.mock('../settings/store-settings.service', () => ({
  StoreSettingsService: class {},
}));
jest.mock('../products/product-admin.service', () => ({
  ProductAdminService: class {},
}));
jest.mock('../users/customer-accounts.service', () => ({
  CustomerAccountsService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./order-code.service', () => ({ OrderCodeService: class {} }));
jest.mock('./order-notifier.service', () => ({
  OrderNotifierService: class {},
}));
jest.mock('./order-pricing.service', () => ({
  OrderPricingService: class {},
}));
jest.mock('./order-emails', () => ({ orderPlacedEmail: jest.fn() }));

import { BadRequestException, ConflictException } from '@nestjs/common';
import { Types } from 'mongoose';
import type { CreateManualOrderDto } from './dto/manual-order.dto';
import { OrderManualService } from './order-manual.service';

const customerId = new Types.ObjectId();
const productId = new Types.ObjectId().toString();
const pricing = {
  orderItems: [
    {
      productId,
      sku: 'IP15-BLK',
      name: 'iPhone 15',
      price: 20_000_000,
      quantity: 1,
    },
  ],
  stockLines: [{ productId, sku: 'IP15-BLK', quantity: 1, name: 'iPhone 15' }],
  subtotal: 20_000_000,
  totalWeight: 500,
  shippingFee: 30_000,
  shippingFeeOriginal: 30_000,
  shippingRule: null,
  shipping: { source: 'fallback', resolvedIds: null, shippingInfo: undefined },
};

function setup() {
  const created: Record<string, unknown>[] = [];
  const orders = {
    create: jest.fn((doc: Record<string, unknown>) => {
      created.push(doc);
      return Promise.resolve(doc);
    }),
    deleteOne: jest.fn(() => Promise.resolve({ deletedCount: 1 })),
    findById: jest.fn(() => ({ lean: () => Promise.resolve(created.at(-1)) })),
  };
  const inventory = {
    costsFor: jest.fn(() =>
      Promise.resolve(new Map([['IP15-BLK', 18_000_000]])),
    ),
    reserveForOrder: jest.fn(() => Promise.resolve()),
  };
  const customers = {
    findCustomer: jest.fn(() =>
      Promise.resolve({ _id: customerId, name: 'Lan', phone: '0901234567' }),
    ),
    findOrCreate: jest.fn(() =>
      Promise.resolve({ _id: customerId, name: 'Minh', phone: '0912345678' }),
    ),
  };
  const service = new OrderManualService(
    orders as never,
    { quote: jest.fn(() => Promise.resolve(pricing)) } as never,
    {
      saveWithUniqueCode: jest.fn(
        async (save: (code: string) => Promise<void>) => {
          await save('DH000123');
          return 'DH000123';
        },
      ),
    } as never,
    inventory as never,
    customers as never,
    {
      findContacts: jest.fn(() => Promise.resolve([{ name: 'Thu ngân' }])),
    } as never,
    { notifyUser: jest.fn(() => Promise.resolve()) } as never,
    { link: jest.fn(() => 'http://shop/don-hang') } as never,
    {
      get: jest.fn(() => Promise.resolve({ orderExpireMinutes: 60 })),
    } as never,
    { searchVariants: jest.fn(() => Promise.resolve([])) } as never,
  );
  return { service, created, orders, inventory, customers };
}

const base: CreateManualOrderDto = {
  items: [{ productId, sku: 'IP15-BLK', quantity: 1 }],
  deliveryMethod: 'pickup',
  paymentMethod: 'cod',
  customerId: customerId.toString(),
  channel: 'store',
  paid: true,
  confirm: true,
};

describe('OrderManualService.create', () => {
  it('đơn nhận tại cửa hàng đã trả tiền: không phí ship, không thu hộ, xác nhận ngay', async () => {
    const { service, created, inventory } = setup();
    await service.create({ ...base, discount: 500_000 }, 'staff1');
    expect(created[0]).toMatchObject({
      code: 'DH000123',
      status: 'confirmed',
      paymentStatus: 'paid',
      shippingFee: 0,
      discount: 500_000,
      totalPrice: 19_500_000,
      receivedAmount: 19_500_000,
      codAmount: 0,
      channel: 'store',
      deliveryMethod: 'pickup',
      createdBy: 'Thu ngân',
      shippingAddress: { receiver: 'Lan', phone: '0901234567' },
    });
    expect((created[0].items as { costPrice?: number }[])[0].costPrice).toBe(
      18_000_000,
    );
    expect(inventory.reserveForOrder).toHaveBeenCalledWith(
      pricing.stockLines,
      'DH000123',
    );
  });

  it('chuyển khoản chưa nhận tiền: chờ thanh toán và có hạn giữ đơn', async () => {
    const { service, created } = setup();
    await service.create(
      {
        ...base,
        deliveryMethod: 'shipping',
        paymentMethod: 'bank',
        paid: false,
        shippingAddress: {
          receiver: 'Lan',
          phone: '0901234567',
          detail: '12 Lê Lợi',
          provinceId: 1,
          wardId: 2,
        },
        shippingFee: 25_000,
      },
      'staff1',
    );
    expect(created[0]).toMatchObject({
      status: 'awaiting_payment',
      paymentStatus: 'pending',
      shippingFee: 25_000,
      totalPrice: 20_025_000,
    });
    expect(created[0].expiresAt).toBeInstanceOf(Date);
  });

  it('khách mới (không có customerId) được tìm/tạo theo SĐT', async () => {
    const { service, customers } = setup();
    await service.create(
      {
        ...base,
        customerId: undefined,
        customer: { name: 'Minh', phone: '0912 345 678' },
      },
      'staff1',
    );
    expect(customers.findOrCreate).toHaveBeenCalledWith({
      name: 'Minh',
      phone: '0912 345 678',
    });
  });

  it('giao hàng mà thiếu địa chỉ thì báo lỗi', async () => {
    const { service } = setup();
    await expect(
      service.create({ ...base, deliveryMethod: 'shipping' }, 'staff1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('trừ kho thất bại thì xoá đơn vừa tạo', async () => {
    const { service, orders, inventory } = setup();
    inventory.reserveForOrder.mockRejectedValueOnce(
      new ConflictException('Hết hàng'),
    );
    await expect(service.create(base, 'staff1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(orders.deleteOne).toHaveBeenCalled();
  });
});
