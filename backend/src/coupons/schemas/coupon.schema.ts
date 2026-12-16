import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type CouponDocument = HydratedDocument<Coupon>;
export type CouponType = 'percent' | 'fixed';

/** Mã giảm giá (UC34). Tiền là số nguyên VND. */
@Schema({ timestamps: true, collection: 'coupons', versionKey: false })
export class Coupon {
  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  code: string;
  @Prop({ trim: true, default: '' }) description: string;
  @Prop({ required: true, enum: ['percent', 'fixed'] }) type: CouponType;
  /** % (1–100) hoặc số tiền giảm. */
  @Prop({ required: true, min: 1 }) value: number;
  /** Giảm tối đa cho loại %. */
  @Prop({ min: 0 }) maxDiscount?: number;
  @Prop({ default: 0, min: 0 }) minOrderValue: number;
  @Prop() startsAt?: Date;
  @Prop() endsAt?: Date;
  /** Tổng số lượt; trống = không giới hạn. */
  @Prop({ min: 1 }) totalLimit?: number;
  @Prop({ default: 1, min: 1 }) perUserLimit: number;
  @Prop({ default: 0, min: 0 }) usedCount: number;
  @Prop({ default: true }) isActive: boolean;
}
export const CouponSchema = SchemaFactory.createForClass(Coupon);

export type CouponUsageDocument = HydratedDocument<CouponUsage>;

/** Một lượt dùng mã gắn với đơn hàng; `released` khi đơn bị huỷ (hoàn lượt). */
@Schema({ timestamps: true, collection: 'coupon_usages', versionKey: false })
export class CouponUsage {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  couponId: Types.ObjectId;
  @Prop({ required: true }) code: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, unique: true })
  orderId: Types.ObjectId;
  @Prop() orderCode?: string;
  @Prop({ required: true, min: 0 }) discount: number;
  @Prop({ enum: ['active', 'released'], default: 'active' }) status:
    'active' | 'released';
}
export const CouponUsageSchema = SchemaFactory.createForClass(CouponUsage);
CouponUsageSchema.index({ couponId: 1, userId: 1, status: 1 });
