import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import type { UserRole } from '../../common/auth/jwt';

export type UserDocument = HydratedDocument<User>;

/** Địa chỉ giao hàng nhúng trong user, kèm mã địa giới ViettelPost để tính phí (UC07). */
@Schema()
export class UserAddress {
  _id: Types.ObjectId;
  @Prop({ required: true, trim: true }) receiver: string;
  @Prop({ required: true, trim: true }) phone: string;
  /** Số nhà, tên đường. */
  @Prop({ required: true, trim: true }) detail: string;
  @Prop() provinceId?: number;
  @Prop({ trim: true }) provinceName?: string;
  @Prop() districtId?: number;
  @Prop() wardId?: number;
  @Prop({ trim: true }) wardName?: string;
  @Prop({ default: false }) isDefault: boolean;
}
const UserAddressSchema = SchemaFactory.createForClass(UserAddress);

@Schema({ timestamps: true, collection: 'users' })
export class User {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ unique: true, sparse: true, lowercase: true, trim: true })
  email?: string;
  @Prop({ unique: true, sparse: true, lowercase: true, trim: true })
  username?: string;
  @Prop({ required: true, select: false }) passwordHash: string;
  @Prop({ default: '', trim: true, index: true }) phone: string;
  @Prop({ default: '' }) avatar: string;

  @Prop({
    required: true,
    enum: ['customer', 'staff', 'admin'],
    default: 'customer',
  })
  role: UserRole;
  /** Quyền của nhân viên (UC39). */
  @Prop({ type: [String], default: [] }) permissions: string[];

  @Prop({ enum: ['active', 'locked'], default: 'active', index: true })
  status: 'active' | 'locked';
  @Prop() lockReason?: string;
  @Prop() lockedAt?: Date;

  /** `undefined` = tài khoản cũ trước khi có xác thực email, coi như đã xác thực. */
  @Prop() emailVerified?: boolean;
  @Prop({ select: false }) emailVerificationSentAt?: Date;

  @Prop({ select: false, default: 0 }) failedLoginAttempts: number;
  @Prop({ select: false }) loginLockedUntil?: Date;

  @Prop({ select: false }) passwordResetOtpHash?: string;
  @Prop({ select: false }) passwordResetOtpExpiresAt?: Date;
  @Prop({ select: false }) passwordResetOtpSentAt?: Date;
  @Prop({ select: false, default: 0 }) passwordResetOtpAttempts: number;

  @Prop({ type: [UserAddressSchema], default: [] }) addresses: UserAddress[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const UserSchema = SchemaFactory.createForClass(User);
UserSchema.index({ role: 1, createdAt: -1 });
UserSchema.index({ 'addresses.provinceId': 1 });
