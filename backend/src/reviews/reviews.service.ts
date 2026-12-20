import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { parsePagination } from '../common/query/pagination';
import { OrderLookupService } from '../orders/order-lookup.service';
import { ProductStockService } from '../products/product-stock.service';
import { ProductsService } from '../products/products.service';
import { UsersService } from '../users/users.service';
import {
  AdminReviewsQueryDto,
  ProductReviewsQueryDto,
  ReviewReplyDto,
  UpsertReviewDto,
} from './dto/review.dto';
import { Review, ReviewDocument } from './schemas/review.schema';

/** Đánh giá sản phẩm: khách đã nhận hàng mới được đánh giá (UC18); admin ẩn/hiện, phản hồi (UC36). */
@Injectable()
export class ReviewsService {
  constructor(
    @InjectModel(Review.name) private readonly reviews: Model<ReviewDocument>,
    private readonly orders: OrderLookupService,
    private readonly stock: ProductStockService,
    private readonly users: UsersService,
    private readonly products: ProductsService,
  ) {}

  async listForProduct(productId: string, query: ProductReviewsQueryDto) {
    if (!isValidObjectId(productId))
      throw new NotFoundException('Không tìm thấy sản phẩm');
    const { page, limit, skip } = parsePagination(query.page, 10, 30, 10);
    const base = {
      productId: new Types.ObjectId(productId),
      status: 'visible',
    };
    const filter: Record<string, unknown> = { ...base };
    if (query.rating) filter.rating = query.rating;
    if (query.withImages) filter['images.0'] = { $exists: true };
    const [data, total, distribution] = await Promise.all([
      this.reviews
        .find(filter)
        .select('-userId')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.reviews.countDocuments(filter).exec(),
      this.reviews.aggregate<{ _id: number; count: number }>([
        { $match: base },
        { $group: { _id: '$rating', count: { $sum: 1 } } },
      ]),
    ]);
    const counts = Object.fromEntries(
      [1, 2, 3, 4, 5].map((star) => [
        star,
        distribution.find((row) => row._id === star)?.count ?? 0,
      ]),
    );
    const totalAll = Object.values(counts).reduce(
      (sum, count) => sum + count,
      0,
    );
    const average = totalAll
      ? Object.entries(counts).reduce(
          (sum, [star, count]) => sum + Number(star) * count,
          0,
        ) / totalAll
      : 0;
    return {
      data,
      total,
      page,
      limit,
      summary: {
        average: Math.round(average * 10) / 10,
        total: totalAll,
        counts,
      },
    };
  }

  async eligibility(userId: string, productId: string) {
    const [canReview, existing] = await Promise.all([
      this.orders.hasDeliveredProduct(userId, productId),
      isValidObjectId(productId)
        ? this.reviews
            .findOne({
              productId: new Types.ObjectId(productId),
              userId: new Types.ObjectId(userId),
            })
            .lean()
        : null,
    ]);
    return { canReview, review: existing };
  }

  /** Tạo mới hoặc sửa đánh giá của chính mình (UC18 bước 6, 5a). */
  async upsert(userId: string, dto: UpsertReviewDto) {
    if (!(await this.orders.hasDeliveredProduct(userId, dto.productId))) {
      throw new ForbiddenException(
        'Bạn chỉ có thể đánh giá sản phẩm đã mua và nhận hàng thành công.',
      );
    }
    const user = await this.users.findById(userId);
    const review = await this.reviews
      .findOneAndUpdate(
        {
          productId: new Types.ObjectId(dto.productId),
          userId: new Types.ObjectId(userId),
        },
        {
          $set: {
            rating: dto.rating,
            content: dto.content?.trim(),
            images: dto.images ?? [],
            userName: user.name,
            userAvatar: user.avatar,
          },
          $setOnInsert: { status: 'visible' },
        },
        { new: true, upsert: true },
      )
      .lean();
    await this.recomputeRating(dto.productId);
    return review;
  }

  /** Số đánh giá đang hiển thị mà cửa hàng chưa phản hồi (huy hiệu ở menu quản trị). */
  async countUnreplied() {
    return this.reviews
      .countDocuments({ status: 'visible', reply: { $exists: false } })
      .exec();
  }

  async listForAdmin(query: AdminReviewsQueryDto) {
    const { page, limit, skip } = parsePagination(query.page, 20, 50, 20);
    const filter: Record<string, unknown> = {};
    if (query.status) filter.status = query.status;
    if (query.rating) filter.rating = query.rating;
    if (query.productId) filter.productId = new Types.ObjectId(query.productId);
    if (query.categoryId) {
      const ids = await this.products.findIdsInCategory(query.categoryId);
      filter.productId = {
        $in: query.productId
          ? ids.filter((id) => id.equals(query.productId))
          : ids,
      };
    }
    if (query.replied === 'true') filter.reply = { $exists: true };
    if (query.replied === 'false') filter.reply = { $exists: false };
    const [data, total] = await Promise.all([
      this.reviews
        .find(filter)
        .populate({ path: 'productId', select: 'name slug', model: 'Product' })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      this.reviews.countDocuments(filter).exec(),
    ]);
    return { data, total, page, limit };
  }

  async setHidden(id: string, hidden: boolean) {
    const review = await this.update(id, {
      $set: { status: hidden ? 'hidden' : 'visible' },
    });
    await this.recomputeRating(review.productId.toString());
    return review;
  }

  async reply(id: string, dto: ReviewReplyDto, actorId: string) {
    const [actor] = await this.users.findContacts([actorId]);
    return this.update(id, {
      $set: {
        reply: {
          content: dto.content.trim(),
          at: new Date(),
          by: actor?.name ?? 'Apple',
        },
      },
    });
  }

  private async update(id: string, update: Record<string, unknown>) {
    if (!isValidObjectId(id))
      throw new NotFoundException('Không tìm thấy đánh giá');
    const review = await this.reviews
      .findByIdAndUpdate(id, update, { new: true })
      .lean();
    if (!review) throw new NotFoundException('Không tìm thấy đánh giá');
    return review;
  }

  /** Điểm trung bình chỉ tính đánh giá đang hiển thị. */
  private async recomputeRating(productId: string) {
    const [row] = await this.reviews.aggregate<{
      average: number;
      count: number;
    }>([
      {
        $match: { productId: new Types.ObjectId(productId), status: 'visible' },
      },
      {
        $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } },
      },
    ]);
    await this.stock.updateRating(
      productId,
      row?.average ?? 0,
      row?.count ?? 0,
    );
  }
}
