import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ActivityLogDocument = HydratedDocument<ActivityLog>;

/** Nhật ký thao tác của admin/nhân viên (UC41). Giữ 365 ngày. */
@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'activity_logs',
  versionKey: false,
})
export class ActivityLog {
  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  actorId: Types.ObjectId;
  @Prop() actorName?: string;
  @Prop() actorRole?: string;
  @Prop({ required: true }) method: string;
  @Prop({ required: true }) path: string;
  @Prop({ required: true, index: true }) module: string;
  @Prop({ required: true }) action: string;
  @Prop() targetId?: string;
  @Prop() statusCode?: number;
  @Prop({ default: true }) success: boolean;
  @Prop() error?: string;
  @Prop() ip?: string;

  createdAt?: Date;
}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);
ActivityLogSchema.index({ createdAt: -1 });
ActivityLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 365 * 86_400, name: 'createdAt_ttl' },
);
