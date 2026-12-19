jest.mock('../orders/order-analytics.service', () => ({
  OrderAnalyticsService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

import { NotFoundException, StreamableFile } from '@nestjs/common';
import { Types } from 'mongoose';
import { readXlsx } from '../common/export/xlsx-reader';
import { CustomerExportService } from './customer-export.service';

describe('CustomerExportService.export', () => {
  const id = new Types.ObjectId();
  function setup(customers: object[]) {
    return new CustomerExportService(
      {
        customersForExport: jest.fn(() => Promise.resolve(customers)),
      } as never,
      {
        customerStats: jest.fn(() =>
          Promise.resolve(
            new Map([
              [
                id.toString(),
                {
                  orders: 3,
                  paidOrders: 2,
                  spent: 1_500_000,
                  lastOrderAt: undefined,
                },
              ],
            ]),
          ),
        ),
      } as never,
    );
  }

  it('xuất mỗi khách một dòng kèm số đơn và tổng chi tiêu', async () => {
    const service = setup([
      {
        _id: id,
        name: 'Lan',
        email: 'lan@x.vn',
        phone: '0901',
        status: 'active',
        addresses: [
          { detail: '1 Lê Lợi', provinceName: 'TP.HCM', isDefault: true },
        ],
      },
    ]);
    const file = await service.export({});
    expect(file).toBeInstanceOf(StreamableFile);
    const chunks: Buffer[] = [];
    for await (const chunk of file.getStream()) chunks.push(chunk as Buffer);
    const rows = readXlsx(Buffer.concat(chunks));
    expect(rows[1]).toEqual(
      expect.arrayContaining(['Lan', '1 Lê Lợi, TP.HCM', '3', '2', '1500000']),
    );
  });

  it('không có khách khớp bộ lọc → 404', async () => {
    await expect(setup([]).export({ status: 'locked' })).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
