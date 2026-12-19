import { BadRequestException } from '@nestjs/common';

/** Cột của file Excel sản phẩm (xuất ra để sửa rồi nhập lại; khi nhập chỉ đọc SKU, giá, tồn kho, giá vốn). */
export const PRODUCT_SHEET_HEADERS = [
  'Tên sản phẩm',
  'Slug',
  'Danh mục',
  'Thương hiệu',
  'Trạng thái',
  'SKU',
  'Phiên bản',
  'Giá bán',
  'Giá gốc (gạch ngang)',
  'Tồn kho',
  'Giá vốn',
];

export const MAX_IMPORT_ROWS = 2000;

export type ImportLine = {
  row: number;
  sku: string;
  price?: number;
  /** null = bỏ giá gạch ngang (ô ghi 0). */
  compareAtPrice?: number | null;
  stock?: number;
  cost?: number;
};

export type ImportError = { row: number; sku?: string; message: string };

/** Tên phiên bản để người dùng nhận ra dòng: màu + các tuỳ chọn (dung lượng, RAM…). */
export function variantText(color?: string, options?: Record<string, unknown>) {
  const values = Object.values(options ?? {}).filter(
    (value): value is string | number =>
      typeof value === 'string' || typeof value === 'number',
  );
  return [color, ...values.map(String)].filter(Boolean).join(' / ');
}

const normalizeHeader = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

/**
 * Số nguyên VND / số lượng từ một ô: nhận 1990000, "1.990.000", "1,990,000 đ", 1.99E7 (ô số của Excel).
 * Ô trống → undefined; số âm, số lẻ, chữ → lỗi.
 */
export function parseSheetInteger(text: string): number | undefined {
  const value = text.trim();
  if (!value) return undefined;
  const digitsOnly = (input: string) => Number(input.replace(/\D/g, ''));
  let number = Number.NaN;
  if (/^\d{1,3}([.,]\d{3})+(\s?(đ|₫|vnd))?$/i.test(value))
    number = digitsOnly(value);
  else if (/^\d+(\.\d+)?(e\+?\d+)?$/i.test(value)) number = Number(value);
  else if (/^\d+\s?(đ|₫|vnd)?$/i.test(value)) number = digitsOnly(value);
  if (!Number.isSafeInteger(number) || number < 0)
    throw new Error(`"${value}" không phải số nguyên không âm`);
  return number;
}

/** Đọc các dòng của sheet thành lệnh cập nhật theo SKU; dòng lỗi ghi vào `errors`, không dừng cả file. */
export function mapImportRows(rows: string[][]) {
  const headerIndex = rows.findIndex((row) =>
    row.some((cell) => normalizeHeader(cell) === 'sku'),
  );
  if (headerIndex < 0)
    throw new BadRequestException(
      'File thiếu cột "SKU". Hãy dùng file xuất từ trang Sản phẩm làm mẫu.',
    );
  const header = rows[headerIndex].map(normalizeHeader);
  const column = (...names: string[]) =>
    header.findIndex((cell) => names.some((name) => cell.startsWith(name)));
  const columns = {
    sku: header.indexOf('sku'),
    price: column('giaban'),
    compareAtPrice: column('giagoc', 'giasosanh'),
    stock: column('tonkho'),
    cost: column('giavon'),
  };
  if (
    columns.price < 0 &&
    columns.compareAtPrice < 0 &&
    columns.stock < 0 &&
    columns.cost < 0
  )
    throw new BadRequestException(
      'File cần ít nhất một cột: Giá bán, Giá gốc, Tồn kho hoặc Giá vốn.',
    );

  const lines: ImportLine[] = [];
  const errors: ImportError[] = [];
  const seen = new Set<string>();
  rows.slice(headerIndex + 1).forEach((cells, offset) => {
    const row = headerIndex + offset + 2;
    const sku = (cells[columns.sku] ?? '').trim();
    if (!sku) return;
    if (seen.has(sku)) {
      errors.push({ row, sku, message: 'SKU bị lặp trong file' });
      return;
    }
    seen.add(sku);
    const read = (index: number) =>
      index < 0 ? undefined : parseSheetInteger(cells[index] ?? '');
    try {
      const compareAtPrice = read(columns.compareAtPrice);
      lines.push({
        row,
        sku,
        price: read(columns.price),
        compareAtPrice: compareAtPrice === 0 ? null : compareAtPrice,
        stock: read(columns.stock),
        cost: read(columns.cost),
      });
    } catch (error) {
      errors.push({
        row,
        sku,
        message:
          error instanceof Error ? error.message : 'Dữ liệu không hợp lệ',
      });
    }
  });
  return { lines, errors };
}
