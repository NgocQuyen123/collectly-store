import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type LoginChallengeDocument = HydratedDocument<LoginChallenge>;

/**
 * Mã đăng nhập bước 2 (xác thực 2 lớp qua email) của admin/nhân viên.
 * Lưu HMAC của mã, không lưu mã; MongoDB tự xoá khi quá `expiresAt` nhờ TTL index.
 */
@Schema({ collection: 'login_challenges', versionKey: false })
export class LoginChallenge {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true }) codeHash: string;
  @Prop({ default: 0 }) attempts: number;
  @Prop({ required: true }) sentAt: Date;

  @Prop({ required: true, expires: 0 })
  expiresAt: Date;
}

export const LoginChallengeSchema =
  SchemaFactory.createForClass(LoginChallenge);
