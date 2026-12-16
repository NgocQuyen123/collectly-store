import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type WebhookLogDocument = HydratedDocument<WebhookLog>;

/** Kết quả đối soát một giao dịch (UC32). */
export const MATCH_STATUSES = [
  'matched',
  'underpaid',
  'overpaid',
  'late',
  'unmatched',
] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

/** Nhật ký giao dịch SePay: chống xử lý trùng + lịch sử đối soát. */
@Schema({ timestamps: true, collection: 'webhook_logs', versionKey: false })
export class WebhookLog {
  @Prop({ required: true, unique: true, index: true })
  transactionId: string;

  @Prop({
    enum: ['processing', 'processed', 'ignored', 'manual_review', 'failed'],
    default: 'processing',
  })
  status: string;

  @Prop({ enum: MATCH_STATUSES, index: true }) matchStatus?: MatchStatus;
  @Prop() amount?: number;
  @Prop() content?: string;
  @Prop() transactionAt?: Date;
  @Prop() code?: string;
  @Prop() transferType?: string;
  @Prop() note?: string;
  @Prop() assignedBy?: string;
  @Prop({ type: MongooseSchema.Types.Mixed })
  payload?: Record<string, unknown>;

  @Prop() error?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const WebhookLogSchema = SchemaFactory.createForClass(WebhookLog);
WebhookLogSchema.index({ matchStatus: 1, createdAt: -1 });
