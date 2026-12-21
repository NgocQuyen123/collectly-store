import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type NotificationDocument = HydratedDocument<Notification>;
export const NOTIFICATION_TYPES = [
  'order',
  'payment',
  'shipping',
  'promotion',
  'return',
  'refund',
  'chat',
  'system',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Thông báo cho một khách (`audience = user`) hoặc cho toàn bộ admin/nhân viên (`audience = staff`). */
@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'notifications',
  versionKey: false,
})
export class Notification {
  @Prop({ enum: ['user', 'staff'], default: 'user', index: true }) audience:
    'user' | 'staff';
  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  userId?: Types.ObjectId;
  @Prop({ required: true, enum: NOTIFICATION_TYPES }) type: NotificationType;
  @Prop({ required: true, trim: true }) title: string;
  @Prop({ trim: true, default: '' }) body: string;
  /** Đường dẫn trên website để mở nội dung liên quan. */
  @Prop() link?: string;
  @Prop() image?: string;
  @Prop() readAt?: Date;
  @Prop({ type: MongooseSchema.Types.ObjectId }) campaignId?: Types.ObjectId;
  createdAt?: Date;
}
export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ userId: 1, createdAt: -1 });
NotificationSchema.index({ userId: 1, readAt: 1 });
