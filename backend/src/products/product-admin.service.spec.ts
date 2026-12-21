jest.mock('@nestjs/mongoose', () => ({ InjectModel: () => () => undefined }));
jest.mock('./schemas/product.schema', () => ({ Product: class Product {} }));
jest.mock('../categories/categories.service', () => ({
  CategoriesService: class {},
}));
jest.mock('../settings/store-settings.service', () => ({
  StoreSettingsService: class {},
}));

import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import { ProductAdminService } from './product-admin.service';

function setup() {
  const productId = new Types.ObjectId();
  const model = {
    updateMany: jest.fn(() => Promise.resolve({ modifiedCount: 2 })),
    updateOne: jest.fn(() => Promise.resolve({ modifiedCount: 1 })),
    find: jest.fn(() => ({
      lean: () =>
        Promise.resolve([
          {
            _id: productId,
            variants: [
              {
                sku: 'A',
                price: 1_000_000,
                stock: 3,
                compareAtPrice: 1_050_000,
              },
              { sku: 'B', price: 2_000_000, stock: 0 },
            ],
          },
        ]),
    })),
  };
  const categories = {
    findByIdOrNull: jest.fn((id: string) =>
      Promise.resolve(
        id === 'missing'
          ? null
          : id === 'child'
            ? { _id: new Types.ObjectId(), parentId: new Types.ObjectId() }
            : { _id: new Types.ObjectId() },
      ),
    ),
  };
  const service = new ProductAdminService(
    model as never,
    categories as never,
    { get: jest.fn(() => Promise.resolve({ lowStockThreshold: 5 })) } as never,
  );
  return { service, model, productId };
}

const ids = [new Types.ObjectId().toString()];

describe('ProductAdminService.bulk', () => {
  it('ẩn hàng loạt', async () => {
    const { service, model } = setup();
    await expect(service.bulk({ ids, action: 'hide' })).resolves.toEqual({
      updated: 2,
    });
    expect(model.updateMany).toHaveBeenCalledWith(expect.anything(), {
      $set: { isActive: false },
    });
  });

  it('cho chuyển sang danh mục gốc hoặc danh mục con', async () => {
    const { service, model } = setup();
    await expect(
      service.bulk({ ids, action: 'category', categoryId: 'parent' }),
    ).resolves.toEqual({ updated: 2 });
    await expect(
      service.bulk({ ids, action: 'category', categoryId: 'child' }),
    ).resolves.toEqual({ updated: 2 });
    expect(model.updateMany).toHaveBeenCalledTimes(2);
  });

  it('không cho chuyển sang danh mục không tồn tại', async () => {
    const { service, model } = setup();
    await expect(
      service.bulk({ ids, action: 'category', categoryId: 'missing' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(model.updateMany).not.toHaveBeenCalled();
  });

  it('tăng giá 10% theo từng SKU, bỏ giá gạch ngang không còn lớn hơn giá mới', async () => {
    const { service, model, productId } = setup();
    await service.bulk({ ids, action: 'price', percent: 10 });
    expect(model.updateOne).toHaveBeenCalledWith(
      { _id: productId, 'variants.sku': 'A' },
      {
        $set: { 'variants.$.price': 1_100_000 },
        $unset: { 'variants.$.compareAtPrice': '' },
      },
    );
    expect(model.updateOne).toHaveBeenCalledWith(
      { _id: productId, 'variants.sku': 'B' },
      { $set: { 'variants.$.price': 2_200_000 } },
    );
  });
});
