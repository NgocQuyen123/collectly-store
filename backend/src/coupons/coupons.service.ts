import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { isDuplicateKey } from '../common/mongo/mongo-errors';
import { evaluateCoupon } from './coupon-rules';
import { CouponDto } from './dto/coupon.dto';
import {
  Coupon,
  CouponDocument,
  CouponUsage,
  CouponUsageDocument,
} from './schemas/coupon.schema';

export type CouponQuote = { code: string; discount: number; error?: string };

/** Mã giảm giá: kiểm tra, giữ lượt khi đặt hàng, hoàn lượt khi huỷ đơn; CRUD cho admin. */
@Injectable()
export class CouponsService {
  constructor(
    @InjectModel(Coupon.name) private readonly coupons: Model<CouponDocument>,
    @InjectModel(CouponUsage.name)
    private readonly usages: Model<CouponUsageDocument>,
  ) {}

  /** Kiểm tra mã cho giỏ hàng/checkout; không ném lỗi mà trả lý do cụ thể (UC13 2a). */
  async quote(
    code: string,
    userId: string,
    subtotal: number,
  ): Promise<CouponQuote> {
    const normalized = code.trim().toUpperCase();
    const coupon = await this.coupons.findOne({ code: normalized }).lean();
    if (!coupon)
      return {
        code: normalized,
        discount: 0,
        error: 'Mã giảm giá không tồn tại.',
      };
    const userUsageCount = await this.countUserUsages(coupon._id, userId);
    const result = evaluateCoupon(coupon, {
      now: new Date(),
      subtotal,
      userUsageCount,
    });
    return result.ok
      ? { code: normalized, discount: result.discount }
      : { code: normalized, discount: 0, error: result.reason };
  }

  /** Trừ lượt khi đặt hàng thành công (nguyên tử theo `totalLimit`). Trả số tiền giảm. */
  async redeem(
    code: string,
    userId: string,
    subtotal: number,
    order: { id: Types.ObjectId; code: string },
  ) {
    const quote = await this.quote(code, userId, subtotal);
    if (quote.error) throw new BadRequestException(quote.error);
    const claimed = await this.coupons
      .findOneAndUpdate(
        {
          code: quote.code,
          isActive: true,
          $or: [
            { totalLimit: null },
            { totalLimit: { $exists: false } },
            { $expr: { $lt: ['$usedCount', '$totalLimit'] } },
          ],
        },
        { $inc: { usedCount: 1 } },
        { new: true },
      )
      .lean();
    if (!claimed)
      throw new BadRequestException('Mã giảm giá đã hết lượt sử dụng.');
    await this.usages.create({
      couponId: claimed._id,
      code: quote.code,
      userId: new Types.ObjectId(userId),
      orderId: order.id,
      orderCode: order.code,
      discount: quote.discount,
    });
    return quote.discount;
  }

  /** Hoàn lượt khi đơn bị huỷ/hết hạn (UC14 11b, UC16). Gọi nhiều lần vẫn an toàn. */
  async release(orderId: Types.ObjectId | string) {
    const usage = await this.usages
      .findOneAndUpdate(
        { orderId: new Types.ObjectId(orderId), status: 'active' },
        { $set: { status: 'released' } },
      )
      .lean();
    if (usage)
      await this.coupons.updateOne(
        { _id: usage.couponId, usedCount: { $gt: 0 } },
        { $inc: { usedCount: -1 } },
      );
  }

  // ---------- Admin (UC34) ----------
  async list() {
    const coupons = await this.coupons.find().sort({ createdAt: -1 }).lean();
    return coupons;
  }

  async usageStats(id: string) {
    const coupon = await this.findOrFail(id);
    const [active, released, totalDiscount] = await Promise.all([
      this.usages
        .countDocuments({ couponId: coupon._id, status: 'active' })
        .exec(),
      this.usages
        .countDocuments({ couponId: coupon._id, status: 'released' })
        .exec(),
      this.usages.aggregate<{ sum: number }>([
        { $match: { couponId: coupon._id, status: 'active' } },
        { $group: { _id: null, sum: { $sum: '$discount' } } },
      ]),
    ]);
    const recent = await this.usages
      .find({ couponId: coupon._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();
    return {
      coupon,
      used: active,
      released,
      totalDiscount: totalDiscount[0]?.sum ?? 0,
      recent,
    };
  }

  async create(dto: CouponDto) {
    this.validateDates(dto);
    try {
      const { maxDiscount, startsAt, endsAt, totalLimit, ...rest } = dto;
      return await this.coupons.create({
        ...rest,
        code: dto.code.toUpperCase(),
        maxDiscount: maxDiscount ?? undefined,
        startsAt: startsAt ?? undefined,
        endsAt: endsAt ?? undefined,
        totalLimit: totalLimit ?? undefined,
      });
    } catch (error) {
      if (isDuplicateKey(error))
        throw new ConflictException('Mã giảm giá đã tồn tại');
      throw error;
    }
  }

  async update(id: string, dto: CouponDto) {
    this.validateDates(dto);
    await this.findOrFail(id);
    const set: Record<string, unknown> = {
      ...dto,
      code: dto.code.toUpperCase(),
    };
    const unset: Record<string, 1> = {};
    for (const key of [
      'maxDiscount',
      'startsAt',
      'endsAt',
      'totalLimit',
    ] as const) {
      if (dto[key] === null) {
        delete set[key];
        unset[key] = 1;
      }
    }
    try {
      return await this.coupons
        .findByIdAndUpdate(
          id,
          {
            $set: set,
            ...(Object.keys(unset).length ? { $unset: unset } : {}),
          },
          { new: true },
        )
        .lean();
    } catch (error) {
      if (isDuplicateKey(error))
        throw new ConflictException('Mã giảm giá đã tồn tại');
      throw error;
    }
  }

  async setActive(id: string, isActive: boolean) {
    await this.findOrFail(id);
    return this.coupons
      .findByIdAndUpdate(id, { $set: { isActive } }, { new: true })
      .lean();
  }

  private countUserUsages(couponId: Types.ObjectId, userId: string) {
    return this.usages
      .countDocuments({
        couponId,
        userId: new Types.ObjectId(userId),
        status: 'active',
      })
      .exec();
  }

  private async findOrFail(id: string) {
    const coupon = isValidObjectId(id)
      ? await this.coupons.findById(id).lean()
      : null;
    if (!coupon) throw new NotFoundException('Không tìm thấy mã giảm giá');
    return coupon;
  }

  private validateDates(dto: CouponDto) {
    if (dto.startsAt && dto.endsAt && dto.endsAt < dto.startsAt)
      throw new BadRequestException('Ngày kết thúc phải sau ngày bắt đầu.');
    if (dto.type === 'percent' && dto.value > 100)
      throw new BadRequestException('Giảm theo % tối đa 100.');
  }
}
