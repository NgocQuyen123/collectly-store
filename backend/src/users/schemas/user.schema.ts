import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

@Schema({ _id: false })
export class UserAddress {
  @Prop({ required: true }) receiver: string;
  @Prop({ required: true }) phone: string;
  @Prop({ required: true }) detail: string;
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
  @Prop({ default: '' }) phone: string;
  @Prop({ select: false }) passwordResetOtpHash?: string;
  @Prop({ select: false }) passwordResetOtpExpiresAt?: Date;
  @Prop({ select: false }) passwordResetOtpSentAt?: Date;
  @Prop({ select: false, default: 0 }) passwordResetOtpAttempts: number;
  @Prop({ required: true, enum: ['customer', 'admin'], default: 'customer' })
  role: 'customer' | 'admin';
  @Prop({ type: [UserAddressSchema], default: [] }) addresses: UserAddress[];
}

export const UserSchema = SchemaFactory.createForClass(User);
