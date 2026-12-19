import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isValidObjectId } from 'mongoose';
import { BrandsService } from '../brands/brands.service';
import { CategoriesService } from '../categories/categories.service';
import { OrderLookupService } from '../orders/order-lookup.service';
import { ProductsService } from '../products/products.service';

/**
 * Xoá danh mục / thương hiệu / sản phẩm (UC23, UC24, UC25) cần đếm dữ liệu ở module khác,
 * nên tách thành module riêng để tránh vòng phụ thuộc categories ↔ products ↔ orders.
 */
@Injectable()
export class CatalogDeletionService {
  constructor(
    private readonly categories: CategoriesService,
    private readonly brands: BrandsService,
    private readonly products: ProductsService,
    private readonly orders: OrderLookupService,
  ) {}

  async deleteCategory(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy danh mục');
    if (await this.categories.hasChildren(id)) {
      throw new ConflictException(
        'Danh mục còn danh mục con, hãy chuyển hoặc xoá danh mục con trước.',
      );
    }
    const count = await this.products.countByCategory(id);
    if (count > 0)
      throw new ConflictException(
        `Danh mục đang có ${count} sản phẩm, hãy chuyển sản phẩm sang danh mục khác trước.`,
      );
    return this.categories.remove(id);
  }

  async deleteBrand(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy thương hiệu');
    const count = await this.products.countByBrand(id);
    if (count > 0)
      throw new ConflictException(
        `Thương hiệu đang gắn với ${count} sản phẩm, không thể xoá.`,
      );
    return this.brands.remove(id);
  }

  /** Sản phẩm đã có trong đơn hàng → chỉ ẩn để giữ lịch sử (UC23 ngoại lệ). */
  async deleteProduct(id: string) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy sản phẩm');
    await this.products.findOne(id);
    if (await this.orders.productHasOrders(id)) {
      await this.products.hide(id);
      return {
        deleted: false,
        hidden: true,
        message:
          'Sản phẩm đã có trong đơn hàng nên được chuyển sang trạng thái ẩn.',
      };
    }
    await this.products.delete(id);
    return { deleted: true, hidden: false };
  }

  /** Xoá hàng loạt: sản phẩm đã có đơn được ẩn thay vì xoá; lỗi của một sản phẩm không chặn sản phẩm khác. */
  async deleteProducts(ids: string[]) {
    let deleted = 0;
    let hidden = 0;
    const failed: { id: string; message: string }[] = [];
    for (const id of ids) {
      try {
        const result = await this.deleteProduct(id);
        if (result.deleted) deleted += 1;
        else hidden += 1;
      } catch (error) {
        failed.push({
          id,
          message:
            error instanceof Error ? error.message : 'Lỗi không xác định',
        });
      }
    }
    return { deleted, hidden, failed };
  }
}
