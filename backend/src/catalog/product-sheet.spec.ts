import { BadRequestException } from '@nestjs/common';
import {
  mapImportRows,
  parseSheetInteger,
  PRODUCT_SHEET_HEADERS,
  variantText,
} from './product-sheet';

describe('parseSheetInteger', () => {
  it('nhận số thô, số có dấu phân cách và ký hiệu đồng', () => {
    expect(parseSheetInteger('1990000')).toBe(1_990_000);
    expect(parseSheetInteger('1.990.000')).toBe(1_990_000);
    expect(parseSheetInteger('1,990,000 đ')).toBe(1_990_000);
    expect(parseSheetInteger('1.99E7')).toBe(19_900_000);
    expect(parseSheetInteger('  ')).toBeUndefined();
  });
  it('từ chối số âm / số lẻ / chữ', () => {
    expect(() => parseSheetInteger('-5')).toThrow();
    expect(() => parseSheetInteger('1.5')).toThrow();
    expect(() => parseSheetInteger('abc')).toThrow();
  });
});

describe('mapImportRows', () => {
  it('đọc theo tên cột của file xuất, bỏ dòng trống, báo SKU lặp và ô sai', () => {
    const blank = PRODUCT_SHEET_HEADERS.map(() => '');
    const row = (values: Record<number, string>) =>
      blank.map((cell, index) => values[index] ?? cell);
    const { lines, errors } = mapImportRows([
      PRODUCT_SHEET_HEADERS,
      row({ 5: 'IP15', 7: '19990000', 8: '0', 9: '12', 10: '' }),
      row({}),
      row({ 5: 'IP15', 7: '1' }),
      row({ 5: 'AP2', 9: 'nhiều' }),
    ]);
    expect(lines).toEqual([
      {
        row: 2,
        sku: 'IP15',
        price: 19_990_000,
        compareAtPrice: null,
        stock: 12,
        cost: undefined,
      },
    ]);
    expect(errors.map((error) => [error.row, error.sku])).toEqual([
      [4, 'IP15'],
      [5, 'AP2'],
    ]);
  });

  it('thiếu cột SKU thì báo lỗi rõ ràng', () => {
    expect(() => mapImportRows([['Tên', 'Giá bán']])).toThrow(
      BadRequestException,
    );
  });
});

describe('variantText', () => {
  it('ghép màu và tuỳ chọn', () => {
    expect(variantText('Đen', { storage: '256GB', ram: 8 })).toBe(
      'Đen / 256GB / 8',
    );
  });
});
