import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import type { InvoiceContent } from '../invoice-content';

export type InvoiceDocument = HydratedDocument<Invoice>;

export const INVOICE_STATUSES = ['issued', 'cancelled'] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

/**
 * Hóa đơn đã phát hành. `content` là bản chụp tại thời điểm phát hành và không bao giờ được sửa:
 * sai thì huỷ (giữ lại bản cũ) rồi phát hành số mới.
 */
@Schema({ timestamps: true, collection: 'invoices', versionKey: false })
export class Invoice {
  /** Số hóa đơn liên tục, bắt đầu từ 1. */
  @Prop({ required: true, unique: true }) number: number;
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  orderId: Types.ObjectId;
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ type: MongooseSchema.Types.Mixed, required: true, immutable: true })
  content: InvoiceContent;
  @Prop({ enum: INVOICE_STATUSES, default: 'issued', index: true })
  status: InvoiceStatus;
  @Prop({ required: true }) issuedAt: Date;
  @Prop() issuedBy?: string;
  @Prop() cancelledAt?: Date;
  @Prop() cancelledBy?: string;
  @Prop({ trim: true }) cancelReason?: string;
  @Prop() sentAt?: Date;
  @Prop() sentTo?: string;
  @Prop({ default: 0 }) sendCount: number;
}

export const InvoiceSchema = SchemaFactory.createForClass(Invoice);
// Mỗi đơn chỉ có một hóa đơn còn hiệu lực.
InvoiceSchema.index(
  { orderId: 1 },
  { unique: true, partialFilterExpression: { status: 'issued' } },
);
