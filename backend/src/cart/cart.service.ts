import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CouponsService } from '../coupons/coupons.service';
import { ProductsService } from '../products/products.service';
import { buildCartLines } from './cart-lines';
import { CartItemDto, RemoveCartItemDto } from './dto/cart.dto';
import { Cart, CartDocument } from './schemas/cart.schema';

/** Giỏ hàng (UC12) và mã giảm giá gắn tạm vào giỏ (UC13). */
@Injectable()
export class CartService {
  constructor(
    @InjectModel(Cart.name) private readonly carts: Model<CartDocument>,
    private readonly products: ProductsService,
    private readonly coupons: CouponsService,
  ) {}

  /** Giỏ hiện tại kèm giá/tồn kho mới nhất, tạm tính, giảm giá và tổng tiền. */
  async get(userId: string, notice?: string) {
    const cart = await this.carts
      .findOne({ userId: new Types.ObjectId(userId) })
      .lean();
    const items = cart?.items ?? [];
    const products = await this.products.findByIds(
      items.map((item) => item.productId.toString()),
    );
    const lines = buildCartLines(items, products);
    const subtotal = lines
      .filter((line) => line.available)
      .reduce(
        (sum, line) => sum + line.price * Math.min(line.quantity, line.stock),
        0,
      );
    const coupon =
      cart?.couponCode && subtotal > 0
        ? await this.coupons.quote(cart.couponCode, userId, subtotal)
        : null;
    const discount = coupon?.discount ?? 0;
    return {
      items: lines,
      itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
      subtotal,
      coupon,
      discount,
      total: subtotal - discount,
      notice,
    };
  }

  /** Thêm vào giỏ, cộng dồn nếu đã có; vượt tồn kho thì giới hạn ở mức tồn kho (UC12 2a). */
  async addItem(userId: string, dto: CartItemDto) {
    const variant = await this.findSellableVariant(dto.productId, dto.sku);
    const cart = await this.loadOrCreate(userId);
    const existing = cart.items.find(
      (item) =>
        item.productId.toString() === dto.productId && item.sku === dto.sku,
    );
    const wanted = (existing?.quantity ?? 0) + dto.quantity;
    const quantity = Math.min(wanted, variant.stock);
    if (existing) {
      existing.quantity = quantity;
      existing.priceAtAdd = variant.price;
    } else {
      cart.items.push({
        productId: new Types.ObjectId(dto.productId),
        sku: dto.sku,
        quantity,
        priceAtAdd: variant.price,
      });
    }
    await cart.save();
    return this.get(
      userId,
      wanted > quantity
        ? `Chỉ còn ${variant.stock} sản phẩm, số lượng đã được giới hạn.`
        : undefined,
    );
  }

  async updateItem(userId: string, dto: CartItemDto) {
    const cart = await this.loadOrCreate(userId);
    const item = cart.items.find(
      (entry) =>
        entry.productId.toString() === dto.productId && entry.sku === dto.sku,
    );
    if (!item) throw new NotFoundException('Sản phẩm không có trong giỏ hàng');
    const variant = await this.findSellableVariant(dto.productId, dto.sku);
    item.quantity = Math.min(dto.quantity, variant.stock);
    item.priceAtAdd = variant.price;
    await cart.save();
    return this.get(
      userId,
      dto.quantity > variant.stock
        ? `Chỉ còn ${variant.stock} sản phẩm.`
        : undefined,
    );
  }

  async removeItem(userId: string, dto: RemoveCartItemDto) {
    await this.carts.updateOne(
      { userId: new Types.ObjectId(userId) },
      {
        $pull: {
          items: { productId: new Types.ObjectId(dto.productId), sku: dto.sku },
        },
      },
    );
    return this.get(userId);
  }

  async applyCoupon(userId: string, code: string) {
    const cart = await this.get(userId);
    if (cart.subtotal <= 0)
      throw new BadRequestException('Giỏ hàng chưa có sản phẩm.');
    const quote = await this.coupons.quote(code, userId, cart.subtotal);
    if (quote.error) throw new BadRequestException(quote.error);
    await this.carts.updateOne(
      { userId: new Types.ObjectId(userId) },
      { $set: { couponCode: quote.code } },
    );
    return this.get(userId);
  }

  async removeCoupon(userId: string) {
    await this.carts.updateOne(
      { userId: new Types.ObjectId(userId) },
      { $unset: { couponCode: 1 } },
    );
    return this.get(userId);
  }

  /** Sau khi đặt hàng: bỏ các dòng đã mua và mã giảm giá đã dùng (UC14 bước 7). */
  async removeOrdered(
    userId: string,
    lines: { productId: string; sku: string }[],
  ) {
    await this.carts.updateOne(
      { userId: new Types.ObjectId(userId) },
      {
        $pull: {
          items: {
            $or: lines.map((line) => ({
              productId: new Types.ObjectId(line.productId),
              sku: line.sku,
            })),
          },
        },
        $unset: { couponCode: 1 },
      },
    );
  }

  private async loadOrCreate(userId: string) {
    const id = new Types.ObjectId(userId);
    return (
      (await this.carts.findOne({ userId: id })) ??
      new this.carts({ userId: id, items: [] })
    );
  }

  private async findSellableVariant(productId: string, sku: string) {
    const [product] = await this.products.findActiveByIds([productId]);
    const variant = product?.variants.find((item) => item.sku === sku);
    if (!product || !variant)
      throw new NotFoundException('Sản phẩm đã ngừng bán hoặc không tồn tại.');
    if (variant.stock <= 0)
      throw new BadRequestException('Phiên bản này đã hết hàng.');
    return variant;
  }
}
