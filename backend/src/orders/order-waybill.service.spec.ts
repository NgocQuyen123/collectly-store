jest.mock('../products/products.service', () => ({
  ProductsService: class {},
}));
jest.mock('../shipping/shipments.service', () => ({
  ShipmentsService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));
jest.mock('./order-fulfillment.service', () => ({
  OrderFulfillmentService: class {},
}));
jest.mock('./order-transitions.service', () => ({
  OrderTransitionsService: class {},
}));

import { BadRequestException, ConflictException } from '@nestjs/common';
import { OrderWaybillService } from './order-waybill.service';

type Shipment = Record<string, unknown>;

function setup(order: Record<string, unknown>, tracking: unknown = null) {
  const moved = { ...order, toObject: () => order };
  const transitions = {
    findOrThrow: jest.fn(() => Promise.resolve(order)),
    move: jest.fn(() => Promise.resolve(moved)),
    moveOrThrow: jest.fn(() => Promise.resolve(moved)),
    findByTrackingCode: jest.fn(() => Promise.resolve(tracking)),
  };
  const shipments = {
    draftDefaults: jest.fn(() =>
      Promise.resolve({
        defaultWeight: 500,
        defaultServiceCode: 'VCN',
        payer: 1,
      }),
    ),
    create: jest.fn(),
    cancel: jest.fn(() => Promise.resolve()),
  };
  const fulfillment = { notifyShippingStage: jest.fn(() => Promise.resolve()) };
  const users = {
    findContacts: jest.fn(() => Promise.resolve([{ name: 'A' }])),
  };
  const products = {
    findByIds: jest.fn(() =>
      Promise.resolve([
        { _id: 'p1', weight: 201, length: 22, width: 12, height: 8 },
      ]),
    ),
  };
  const service = new OrderWaybillService(
    transitions as never,
    shipments as never,
    fulfillment as never,
    users as never,
    products as never,
  );
  return { service, transitions, shipments, fulfillment };
}

const confirmed = {
  _id: 'o1',
  code: 'DH001',
  status: 'confirmed',
  deliveryMethod: 'shipping',
  paymentMethod: 'bank',
  totalPrice: 1000,
  shippingAddress: { provinceId: 33, wardId: 52731 },
  items: [{ productId: { toString: () => 'p1' }, name: 'iPhone', quantity: 1 }],
};

describe('OrderWaybillService.create (file Excel)', () => {
  it('đưa đơn vào hàng đợi, KHÔNG gọi ViettelPost, chuyển sang chờ lấy hàng', async () => {
    const { service, transitions, shipments } = setup(confirmed);
    await service.create('o1', {}, 'u1');
    expect(shipments.create).not.toHaveBeenCalled();
    const [, to, options] = transitions.move.mock.calls[0] as unknown as [
      string,
      string,
      { from: string[]; set: Shipment },
    ];
    expect(to).toBe('awaiting_pickup');
    expect(options.from).toEqual(['confirmed']);
    expect(options.set['shipment.exportStatus']).toBe('pending');
    expect(options.set['shipment.weight']).toBe(201);
    expect(options.set['shipment.serviceCode']).toBe('VCN');
  });

  it('dùng thông số admin nhập thay cho thông số tự tính', async () => {
    const { service, transitions } = setup(confirmed);
    await service.create('o1', { weight: 900, serviceCode: 'VTK' }, 'u1');
    const options = (
      transitions.move.mock.calls[0] as unknown as [
        string,
        string,
        { set: Shipment },
      ]
    )[2];
    expect(options.set['shipment.weight']).toBe(900);
    expect(options.set['shipment.serviceCode']).toBe('VTK');
  });

  it('không tạo lần hai, đơn chưa xác nhận hoặc địa chỉ thiếu phường/xã', async () => {
    await expect(
      setup({
        ...confirmed,
        shipment: { exportStatus: 'pending' },
      }).service.create('o1', {}, 'u'),
    ).rejects.toThrow(ConflictException);
    await expect(
      setup({ ...confirmed, status: 'pending' }).service.create('o1', {}, 'u'),
    ).rejects.toThrow(ConflictException);
    await expect(
      setup({
        ...confirmed,
        shippingAddress: { provinceId: 33 },
      }).service.create('o1', {}, 'u'),
    ).rejects.toThrow(BadRequestException);
  });
});

describe('OrderWaybillService.assignTrackingCode', () => {
  const queued = {
    ...confirmed,
    status: 'awaiting_pickup',
    shipment: { exportStatus: 'pending' },
  };

  it('gán mã cho đơn tạo qua file Excel và báo khách', async () => {
    const { service, transitions, fulfillment } = setup(queued);
    await service.assignTrackingCode('o1', ' VTP123456 ', 'u1');
    const options = (
      transitions.move.mock.calls[0] as unknown as [
        string,
        string,
        { set: Shipment },
      ]
    )[2];
    expect(options.set['shipment.trackingCode']).toBe('VTP123456');
    expect(options.set['shipment.exportStatus']).toBe('exported');
    expect(fulfillment.notifyShippingStage).toHaveBeenCalled();
  });

  it('từ chối mã đã gắn với đơn khác, đơn đã có mã, đơn không đi qua file Excel', async () => {
    await expect(
      setup(queued, { code: 'DH999' }).service.assignTrackingCode(
        'o1',
        'VTP123456',
        'u',
      ),
    ).rejects.toThrow(ConflictException);
    await expect(
      setup({
        ...queued,
        shipment: { exportStatus: 'exported', trackingCode: 'X1234' },
      }).service.assignTrackingCode('o1', 'VTP123456', 'u'),
    ).rejects.toThrow(ConflictException);
    await expect(
      setup({
        ...queued,
        shipment: { trackingCode: 'API1234' },
      }).service.assignTrackingCode('o1', 'VTP123456', 'u'),
    ).rejects.toThrow(ConflictException);
  });
});

describe('OrderWaybillService.cancel', () => {
  it('huỷ vận đơn trong hàng đợi: không gọi ViettelPost, đơn về "Đã xác nhận"', async () => {
    const { service, transitions, shipments } = setup({
      ...confirmed,
      status: 'awaiting_pickup',
      shipment: { exportStatus: 'pending' },
    });
    await service.cancel('o1', undefined, 'u1');
    expect(shipments.cancel).not.toHaveBeenCalled();
    expect(transitions.moveOrThrow.mock.calls[0][1]).toBe('confirmed');
  });

  it('vận đơn tạo bằng API cũ vẫn huỷ qua ViettelPost', async () => {
    const { service, shipments } = setup({
      ...confirmed,
      status: 'awaiting_pickup',
      shipment: { trackingCode: 'API1234' },
    });
    await service.cancel('o1', 'nhầm', 'u1');
    expect(shipments.cancel).toHaveBeenCalledWith('API1234', 'nhầm');
  });

  it('đơn chưa có vận đơn → 409', async () => {
    await expect(
      setup({ ...confirmed, status: 'awaiting_pickup' }).service.cancel(
        'o1',
        undefined,
        'u',
      ),
    ).rejects.toThrow(ConflictException);
  });
});
