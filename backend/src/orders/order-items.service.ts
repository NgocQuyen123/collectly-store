import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import { ProductsService } from '../products/products.service';
import { OrderItemDto } from './dto/order-input.dto';

export type OrderItemsQuote = {
  orderItems: Array<Record<string, unknown>>;
  subtotal: number;
  totalQuantity: number;
};

/** Dựng dòng hàng của đơn từ giỏ: kiểm sản phẩm đang bán, SKU, tồn kho, giá; tính tạm tính. */
@Injectable()
export class OrderItemsService {
  constructor(private readonly products: ProductsService) {}

  async build(requestedItems: OrderItemDto[]): Promise<OrderItemsQuote> {
    const foundProducts = await this.products.findActiveByIds(
      requestedItems.map((item) => item.productId),
    );
    const productsById = new Map(
      foundProducts.map((product) => [product._id.toString(), product]),
    );
    const orderItems: Array<Record<string, unknown>> = [];
    let subtotal = 0;
    let totalQuantity = 0;

    for (const requested of requestedItems) {
      const product = productsById.get(requested.productId);
      if (!product)
        throw new NotFoundException(
          `Không tìm thấy sản phẩm đang bán: ${requested.productId}`,
        );
      const variant = product.variants.find(
        (item) => item.sku === requested.sku,
      );
      if (!variant)
        throw new NotFoundException(
          `Không tìm thấy SKU ${requested.sku} của sản phẩm.`,
        );
      if (variant.stock < requested.quantity) {
        throw new ConflictException(`SKU ${requested.sku} không đủ tồn kho.`);
      }
      if (!Number.isSafeInteger(variant.price) || variant.price < 0) {
        throw new ConflictException(
          `Giá của SKU ${requested.sku} không hợp lệ.`,
        );
      }

      subtotal += variant.price * requested.quantity;
      totalQuantity += requested.quantity;
      if (!Number.isSafeInteger(subtotal))
        throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
      orderItems.push({
        productId: new Types.ObjectId(requested.productId),
        sku: variant.sku,
        name: product.name,
        price: variant.price,
        quantity: requested.quantity,
        color: variant.color?.name,
        storage:
          typeof variant.options?.storage === 'string'
            ? variant.options.storage
            : undefined,
        image: variant.color?.images?.[0]?.url,
      });
    }

    return { orderItems, subtotal, totalQuantity };
  }
}
