import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Types } from 'mongoose';
import type { InventoryLine } from '../inventory/inventory.service';
import { ProductsService } from '../products/products.service';
import { OrderItemDto } from './dto/order-input.dto';
import type { OrderItem } from './schemas/order.schema';

export type OrderItemsQuote = {
  orderItems: OrderItem[];
  stockLines: InventoryLine[];
  subtotal: number;
  totalQuantity: number;
  /** Tổng khối lượng (gram), sản phẩm thiếu khối lượng lấy `defaultWeight`. */
  totalWeight: number;
};

/** Dựng dòng hàng của đơn: kiểm sản phẩm đang bán, SKU, tồn kho, giá; tính tạm tính và khối lượng. */
@Injectable()
export class OrderItemsService {
  constructor(private readonly products: ProductsService) {}

  async build(
    requestedItems: OrderItemDto[],
    defaultWeight = 500,
  ): Promise<OrderItemsQuote> {
    const merged = new Map<string, OrderItemDto>();
    for (const item of requestedItems) {
      const key = `${item.productId}:${item.sku}`;
      const existing = merged.get(key);
      merged.set(
        key,
        existing
          ? { ...existing, quantity: existing.quantity + item.quantity }
          : { ...item },
      );
    }
    const items = [...merged.values()];
    const foundProducts = await this.products.findActiveByIds(
      items.map((item) => item.productId),
    );
    const productsById = new Map(
      foundProducts.map((product) => [product._id.toString(), product]),
    );
    const orderItems: OrderItem[] = [];
    const stockLines: InventoryLine[] = [];
    let subtotal = 0;
    let totalQuantity = 0;
    let totalWeight = 0;

    for (const requested of items) {
      const product = productsById.get(requested.productId);
      if (!product)
        throw new NotFoundException(
          'Có sản phẩm trong đơn đã ngừng kinh doanh.',
        );
      const variant = product.variants.find(
        (item) => item.sku === requested.sku,
      );
      if (!variant)
        throw new NotFoundException(
          `Phiên bản ${requested.sku} của "${product.name}" không còn bán.`,
        );
      if (variant.stock < requested.quantity) {
        throw new ConflictException(
          variant.stock > 0
            ? `"${product.name}" chỉ còn ${variant.stock} sản phẩm.`
            : `"${product.name}" (${requested.sku}) đã hết hàng.`,
        );
      }
      if (!Number.isSafeInteger(variant.price) || variant.price < 0) {
        throw new ConflictException(
          `Giá của SKU ${requested.sku} không hợp lệ.`,
        );
      }

      const weight =
        product.weight && product.weight > 0 ? product.weight : defaultWeight;
      subtotal += variant.price * requested.quantity;
      totalQuantity += requested.quantity;
      totalWeight += weight * requested.quantity;
      if (!Number.isSafeInteger(subtotal))
        throw new ConflictException('Tổng tiền đơn hàng vượt giới hạn.');
      orderItems.push({
        productId: new Types.ObjectId(requested.productId),
        sku: variant.sku,
        name: product.name,
        price: variant.price,
        quantity: requested.quantity,
        weight,
        color: variant.color?.name,
        storage:
          typeof variant.options?.storage === 'string'
            ? variant.options.storage
            : undefined,
        image: variant.color?.images?.[0]?.url,
      });
      stockLines.push({
        productId: requested.productId,
        sku: variant.sku,
        quantity: requested.quantity,
        name: product.name,
      });
    }

    return { orderItems, stockLines, subtotal, totalQuantity, totalWeight };
  }
}
