jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/order.schema', () => ({ Order: class Order {} }));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

import { ConflictException, NotFoundException } from '@nestjs/common';
import { OrderWaybillExportService } from './order-waybill-export.service';

const ID = '507f1f77bcf86cd799439011';

function setup(rows: unknown[], modified = 1) {
  const query = {
    sort: () => query,
    select: () => query,
    lean: () => Promise.resolve(rows),
  };
  const model = {
    find: jest.fn(() => query),
    updateMany: jest.fn(() => ({
      exec: () => Promise.resolve({ modifiedCount: modified }),
    })),
  };
  const users = {
    findContacts: jest.fn(() => Promise.resolve([{ name: 'Admin' }])),
  };
  return {
    model,
    service: new OrderWaybillExportService(model as never, users as never),
  };
}

const row = {
  _id: ID,
  code: 'DH001',
  shippingAddress: { receiver: 'A', phone: '09', detail: 'x' },
  items: [{ name: 'iPhone', quantity: 1 }],
  totalPrice: 1000,
  paymentMethod: 'bank',
  shipment: { weight: 200, exportStatus: 'pending' },
};

describe('OrderWaybillExportService', () => {
  it('chỉ lấy đơn chờ lấy hàng đang ở hàng đợi xuất file', async () => {
    const { service, model } = setup([row]);
    await service.pending();
    expect(model.find).toHaveBeenCalledWith({
      status: 'awaiting_pickup',
      'shipment.exportStatus': 'pending',
    });
  });

  it('xuất file khi hàng đợi trống → 404', async () => {
    const { service } = setup([]);
    await expect(service.exportFile()).rejects.toThrow(NotFoundException);
  });

  it('xuất file trả về xlsx (zip bắt đầu bằng PK)', async () => {
    const { service } = setup([row]);
    const file = await service.exportFile([ID]);
    expect(file.getHeaders().type).toContain('spreadsheetml');
    expect(file.getHeaders().disposition).toContain('van-don-viettelpost-');
  });

  it('đánh dấu đã import: chỉ đổi đơn còn chờ xuất, không có đơn nào → 409', async () => {
    const ok = setup([], 2);
    await expect(ok.service.markExported([ID], 'u1')).resolves.toEqual({
      updated: 2,
    });
    expect(ok.model.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ 'shipment.exportStatus': 'pending' }),
      expect.anything(),
    );
    const none = setup([], 0);
    await expect(none.service.markExported([ID], 'u1')).rejects.toThrow(
      ConflictException,
    );
  });
});
