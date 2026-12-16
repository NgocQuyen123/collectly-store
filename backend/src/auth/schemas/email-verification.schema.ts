import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type EmailVerificationDocument = HydratedDocument<EmailVerification>;

/** Token xác thực email (UC02); MongoDB tự xoá khi quá `expiresAt` nhờ TTL index. */
@Schema({ collection: 'email_verifications', versionKey: false })
export class EmailVerification {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;

  @Prop({ required: true, unique: true })
  tokenHash: string;

  @Prop({ required: true, expires: 0 })
  expiresAt: Date;
}

export const EmailVerificationSchema =
  SchemaFactory.createForClass(EmailVerification);
