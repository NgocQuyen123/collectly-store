jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/stock-receipt.schema', () => ({
  StockReceipt: class StockReceipt {},
}));
jest.mock('./suppliers.service', () => ({ SuppliersService: class {} }));
jest.mock('../products/products.service', () => ({
  ProductsService: class {},
}));
jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

import { ConflictException } from '@nestjs/common';
import { StockReceiptsService } from './stock-receipts.service';

const lean = <T>(value: T) => ({ lean: () => Promise.resolve(value) });
const PRODUCT_ID = '507f1f77bcf86cd799439011';

describe('StockReceiptsService.create', () => {
  const model = {
    findOne: jest.fn(),
    create: jest.fn(),
    updateOne: jest.fn(),
    findByIdAndUpdate: jest.fn(),
  };
  const inventory = { receive: jest.fn() };
  const service = new StockReceiptsService(
    model as never,
    { findById: jest.fn() } as never,
    {
      findByIds: jest
        .fn()
        .mockResolvedValue([
          { _id: PRODUCT_ID, name: 'iPhone 16', variants: [{ sku: 'IP16' }] },
        ]),
    } as never,
    inventory as never,
    { findAccessById: jest.fn().mockResolvedValue({ name: 'Kho' }) } as never,
  );
  const dto = {
    items: [{ productId: PRODUCT_ID, sku: 'IP16', quantity: 2, unitCost: 100 }],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    model.findOne.mockReturnValue({
      sort: () => lean({ code: 'PN000009' }),
    });
    model.create.mockImplementation((data: object) =>
      Promise.resolve({ _id: 'r1', ...data }),
    );
  });

  it('cộng kho theo mã phiếu kế tiếp rồi đánh dấu hoàn tất', async () => {
    inventory.receive.mockResolvedValue([]);
    model.findByIdAndUpdate.mockReturnValue(lean({ status: 'completed' }));
    await expect(
      service.create(dto, '507f1f77bcf86cd799439012'),
    ).resolves.toEqual({ status: 'completed' });
    expect(model.create).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'PN000010', totalCost: 200 }),
    );
    expect(inventory.receive).toHaveBeenCalledWith(
      [expect.objectContaining({ sku: 'IP16', quantity: 2, unitCost: 100 })],
      'PN000010',
      '507f1f77bcf86cd799439012',
    );
  });

  it('cộng kho lỗi → phiếu "lỗi" kèm lý do và báo 409', async () => {
    inventory.receive.mockRejectedValue(new Error('Không tìm thấy phiên bản'));
    model.updateOne.mockResolvedValue({});
    await expect(
      service.create(dto, '507f1f77bcf86cd799439012'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(model.updateOne).toHaveBeenCalledWith(
      { _id: 'r1' },
      {
        $set: { status: 'failed', failureReason: 'Không tìm thấy phiên bản' },
      },
    );
  });
});
