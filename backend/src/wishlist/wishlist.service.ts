import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { ProductsService } from '../products/products.service';
import { Wishlist, WishlistDocument } from './schemas/wishlist.schema';

const MAX_ITEMS = 200;

/** Sản phẩm yêu thích của khách. */
@Injectable()
export class WishlistService {
  constructor(
    @InjectModel(Wishlist.name)
    private readonly wishlists: Model<WishlistDocument>,
    private readonly products: ProductsService,
  ) {}

  async ids(userId: string) {
    const wishlist = await this.wishlists
      .findOne({ userId: new Types.ObjectId(userId) })
      .lean();
    return (wishlist?.productIds ?? []).map((id) => id.toString());
  }

  /** Danh sách sản phẩm, đánh dấu sản phẩm đã ngừng bán. */
  async list(userId: string) {
    const ids = await this.ids(userId);
    if (!ids.length) return [];
    const products = await this.products.findByIds(ids);
    const byId = new Map(
      products.map((product) => [product._id.toString(), product]),
    );
    return ids
      .reverse()
      .map((id) => byId.get(id))
      .filter((product) => product !== undefined)
      .map((product) => {
        const prices = product.variants.map((variant) => variant.price);
        return {
          _id: product._id,
          name: product.name,
          slug: product.slug,
          image: product.variants[0]?.color?.images?.[0]?.url,
          minPrice: prices.length ? Math.min(...prices) : 0,
          inStock: product.variants.some((variant) => variant.stock > 0),
          available: product.isActive,
          ratingAvg: product.ratingAvg,
        };
      });
  }

  /** Thêm nếu chưa có, bỏ nếu đã có. */
  async toggle(userId: string, productId: string) {
    if (!isValidObjectId(productId))
      throw new NotFoundException('Không tìm thấy sản phẩm');
    const user = new Types.ObjectId(userId);
    const product = new Types.ObjectId(productId);
    const removed = await this.wishlists.updateOne(
      { userId: user, productIds: product },
      { $pull: { productIds: product } },
    );
    if (removed.modifiedCount) return { liked: false };
    const [found] = await this.products.findActiveByIds([productId]);
    if (!found) throw new NotFoundException('Sản phẩm đã ngừng bán');
    const current = await this.ids(userId);
    if (current.length >= MAX_ITEMS)
      throw new BadRequestException(
        `Danh sách yêu thích tối đa ${MAX_ITEMS} sản phẩm.`,
      );
    await this.wishlists.updateOne(
      { userId: user },
      { $addToSet: { productIds: product } },
      { upsert: true },
    );
    return { liked: true };
  }

  async remove(userId: string, productId: string) {
    if (!isValidObjectId(productId)) return { liked: false };
    await this.wishlists.updateOne(
      { userId: new Types.ObjectId(userId) },
      { $pull: { productIds: new Types.ObjectId(productId) } },
    );
    return { liked: false };
  }
}
