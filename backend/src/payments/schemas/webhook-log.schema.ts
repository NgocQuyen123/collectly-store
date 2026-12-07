import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type WebhookLogDocument = HydratedDocument<WebhookLog>;

@Schema({ timestamps: true, collection: 'webhook_logs', versionKey: false })
export class WebhookLog {
  @Prop({ required: true, unique: true, index: true })
  transactionId: string;

  @Prop({
    enum: ['processing', 'processed', 'ignored', 'manual_review', 'failed'],
    default: 'processing',
  })
  status: string;

  @Prop() code?: string;
  @Prop() transferType?: string;
  @Prop({ type: MongooseSchema.Types.Mixed })
  payload?: Record<string, unknown>;

  @Prop() error?: string;

  createdAt?: Date;
  updatedAt?: Date;
}

export const WebhookLogSchema = SchemaFactory.createForClass(WebhookLog);
