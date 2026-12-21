import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { toXlsx } from '../common/export/xlsx';
import { readXlsx } from '../common/export/xlsx-reader';
import { InventoryService } from '../inventory/inventory.service';
import { AdminProductPageQueryDto } from '../products/dto/admin-product.dto';
import { ProductAdminService } from '../products/product-admin.service';
import { UsersService } from '../users/users.service';
import {
  type ImportError,
  mapImportRows,
  MAX_IMPORT_ROWS,
  PRODUCT_SHEET_HEADERS,
  variantText,
} from './product-sheet';
import 'multer';

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const XLSX_TYPE =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Xuất / nhập Excel sản phẩm: xuất mỗi SKU một dòng (kèm giá vốn từ kho),
 * nhập lại để cập nhật hàng loạt giá bán, giá gạch ngang, tồn kho (ghi nhật ký kho) và giá vốn theo SKU.
 */
@Injectable()
export class CatalogTransferService {
  constructor(
    private readonly products: ProductAdminService,
    private readonly inventory: InventoryService,
    private readonly users: UsersService,
  ) {}

  /** Giá vốn / tồn kho là dữ liệu kho: chỉ admin hoặc nhân viên có quyền "inventory". */
  private async canManageStock(actorId: string) {
    const account = await this.users.findAccessById(actorId);
    return (
      account?.role === 'admin' ||
      (account?.permissions ?? []).includes('inventory')
    );
  }

  async exportProducts(query: AdminProductPageQueryDto, actorId: string) {
    const rows = await this.products.variantRows(query);
    if (!rows.length)
      throw new NotFoundException('Không có sản phẩm nào khớp bộ lọc.');
    const withCost = await this.canManageStock(actorId);
    const costs = withCost
      ? await this.inventory.costsFor(rows.map((row) => row.sku))
      : new Map<string, number>();
    const headers = withCost
      ? PRODUCT_SHEET_HEADERS
      : PRODUCT_SHEET_HEADERS.slice(0, -1);
    const workbook = toXlsx(
      headers,
      rows.map((row) => [
        row.name,
        row.slug,
        row.category ?? '',
        row.brand ?? '',
        row.isActive ? 'Đang bán' : 'Đang ẩn',
        row.sku,
        variantText(row.color, row.options),
        row.price,
        row.compareAtPrice ?? '',
        row.stock,
        ...(withCost ? [costs.get(row.sku) ?? ''] : []),
      ]),
      'San pham',
    );
    const date = new Date().toISOString().slice(0, 10);
    return new StreamableFile(workbook, {
      type: XLSX_TYPE,
      disposition: `attachment; filename="san-pham-${date}.xlsx"`,
    });
  }

  async importProducts(file: Express.Multer.File | undefined, actorId: string) {
    if (!file?.buffer?.length)
      throw new BadRequestException('Vui lòng chọn file Excel (.xlsx).');
    if (!/\.xlsx$/i.test(file.originalname))
      throw new BadRequestException(
        'Chỉ hỗ trợ file .xlsx (Excel / Google Sheets → Tải xuống .xlsx).',
      );
    if (file.size > MAX_FILE_BYTES)
      throw new BadRequestException('File quá lớn (tối đa 5MB).');
    let rows: string[][];
    try {
      rows = readXlsx(file.buffer);
    } catch {
      throw new BadRequestException(
        'Không đọc được file. Hãy mở bằng Excel và lưu lại dạng .xlsx.',
      );
    }
    const { lines, errors } = mapImportRows(rows);
    if (!lines.length && !errors.length)
      throw new BadRequestException('File không có dòng dữ liệu nào.');
    if (lines.length > MAX_IMPORT_ROWS)
      throw new BadRequestException(
        `Tối đa ${MAX_IMPORT_ROWS.toLocaleString('vi-VN')} dòng mỗi lần nhập.`,
      );
    const touchesStock = lines.some(
      (line) => line.stock !== undefined || line.cost !== undefined,
    );
    if (touchesStock && !(await this.canManageStock(actorId)))
      throw new ForbiddenException(
        'Cần quyền "Tồn kho" để cập nhật tồn kho / giá vốn từ file. Hãy xoá 2 cột đó hoặc nhờ quản trị viên.',
      );

    const skus = lines.map((line) => line.sku);
    const [variants, costs] = await Promise.all([
      this.products.findVariantsBySku(skus),
      this.inventory.costsFor(skus),
    ]);
    let updated = 0;
    let unchanged = 0;
    const failures: ImportError[] = [...errors];
    for (const line of lines) {
      const current = variants.get(line.sku);
      if (!current) {
        failures.push({
          row: line.row,
          sku: line.sku,
          message: 'Không tìm thấy SKU',
        });
        continue;
      }
      try {
        let changed = false;
        const price =
          line.price !== undefined && line.price !== current.price
            ? line.price
            : undefined;
        const compare =
          line.compareAtPrice === null
            ? current.compareAtPrice !== undefined
              ? null
              : undefined
            : line.compareAtPrice !== current.compareAtPrice
              ? line.compareAtPrice
              : undefined;
        if (price !== undefined || compare !== undefined)
          changed = await this.products.setVariantPrice(
            line.sku,
            price,
            compare,
          );
        if (line.stock !== undefined && line.stock !== current.stock) {
          await this.inventory.adjust(
            {
              productId: current.productId,
              sku: line.sku,
              type: 'adjust',
              quantity: line.stock - current.stock,
              note: 'Cập nhật từ file Excel',
            },
            actorId,
          );
          changed = true;
        }
        if (line.cost !== undefined && line.cost !== costs.get(line.sku)) {
          await this.inventory.setCost(
            {
              productId: current.productId,
              sku: line.sku,
              costPrice: line.cost,
            },
            actorId,
          );
          changed = true;
        }
        if (changed) updated += 1;
        else unchanged += 1;
      } catch (error) {
        failures.push({
          row: line.row,
          sku: line.sku,
          message:
            error instanceof Error ? error.message : 'Lỗi không xác định',
        });
      }
    }
    failures.sort((a, b) => a.row - b.row);
    return {
      total: lines.length + errors.length,
      updated,
      unchanged,
      failed: failures.length,
      errors: failures.slice(0, 200),
    };
  }
}
