jest.mock('../inventory/inventory.service', () => ({
  InventoryService: class {},
}));
jest.mock('../products/product-admin.service', () => ({
  ProductAdminService: class {},
}));
jest.mock('../users/users.service', () => ({ UsersService: class {} }));

import { ForbiddenException } from '@nestjs/common';
import { toXlsx } from '../common/export/xlsx';
import { CatalogTransferService } from './catalog-transfer.service';

const file = (
  rows: unknown[][],
  headers = ['SKU', 'Giá bán', 'Tồn kho', 'Giá vốn'],
) => {
  const buffer = toXlsx(headers, rows);
  return {
    buffer,
    size: buffer.length,
    originalname: 'san-pham.xlsx',
  } as Express.Multer.File;
};

function setup(role: 'admin' | 'staff', permissions: string[] = []) {
  const products = {
    findVariantsBySku: jest.fn(() =>
      Promise.resolve(
        new Map([
          ['IP15', { productId: 'p1', name: 'iPhone', stock: 5, price: 100 }],
          ['AP2', { productId: 'p2', name: 'AirPods', stock: 9, price: 50 }],
        ]),
      ),
    ),
    setVariantPrice: jest.fn(() => Promise.resolve(true)),
  };
  const inventory = {
    costsFor: jest.fn(() => Promise.resolve(new Map([['AP2', 30]]))),
    adjust: jest.fn(() => Promise.resolve({})),
    setCost: jest.fn(() => Promise.resolve({})),
  };
  const service = new CatalogTransferService(
    products as never,
    inventory as never,
    {
      findAccessById: jest.fn(() => Promise.resolve({ role, permissions })),
    } as never,
  );
  return { service, products, inventory };
}

describe('CatalogTransferService.importProducts', () => {
  it('cập nhật giá, tồn kho (qua nhật ký kho) và giá vốn theo SKU; SKU lạ báo lỗi', async () => {
    const { service, products, inventory } = setup('admin');
    const result = await service.importProducts(
      file([
        ['IP15', 120, 8, ''],
        ['AP2', 50, 9, 30],
        ['XX', 1, 1, 1],
      ]),
      'a1',
    );
    expect(products.setVariantPrice).toHaveBeenCalledWith(
      'IP15',
      120,
      undefined,
    );
    expect(inventory.adjust).toHaveBeenCalledWith(
      expect.objectContaining({ sku: 'IP15', quantity: 3, type: 'adjust' }),
      'a1',
    );
    expect(inventory.setCost).not.toHaveBeenCalled();
    expect(result).toMatchObject({ updated: 1, unchanged: 1, failed: 1 });
    expect(result.errors[0]).toMatchObject({ row: 4, sku: 'XX' });
  });

  it('nhân viên không có quyền tồn kho không được đổi tồn kho / giá vốn', async () => {
    const { service } = setup('staff', ['products']);
    await expect(
      service.importProducts(file([['IP15', 120, 8, '']]), 's1'),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('nhân viên sản phẩm vẫn nhập được file chỉ có giá', async () => {
    const { service, products } = setup('staff', ['products']);
    const result = await service.importProducts(
      file([['IP15', 99]], ['SKU', 'Giá bán']),
      's1',
    );
    expect(products.setVariantPrice).toHaveBeenCalledWith(
      'IP15',
      99,
      undefined,
    );
    expect(result.updated).toBe(1);
  });
});
