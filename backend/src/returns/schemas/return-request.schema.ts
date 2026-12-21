import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';
import {
  RefundBankAccount,
  RefundBankAccountSchema,
} from '../../refunds/schemas/refund.schema';

export type ReturnRequestDocument = HydratedDocument<ReturnRequest>;

export const RETURN_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'received',
  'completed',
  'cancelled',
] as const;
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

@Schema({ _id: false })
export class ReturnItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  productId: Types.ObjectId;
  @Prop({ required: true }) sku: string;
  @Prop({ required: true }) name: string;
  @Prop({ required: true, min: 0 }) price: number;
  @Prop({ required: true, min: 1 }) quantity: number;
  @Prop() image?: string;
}

const ReturnItemSchema = SchemaFactory.createForClass(ReturnItem);

@Schema({ _id: false })
export class ReturnHistoryEntry {
  @Prop({ required: true }) status: string;
  @Prop({ required: true }) at: Date;
  @Prop() by?: string;
  @Prop() note?: string;
}

const ReturnHistoryEntrySchema =
  SchemaFactory.createForClass(ReturnHistoryEntry);

/** Yêu cầu trả hàng (UC19 khách gửi, UC31 admin xử lý). Loại 'exchange' chỉ còn trong dữ liệu cũ: khách không còn gửi được. */
@Schema({ timestamps: true, collection: 'return_requests', versionKey: false })
export class ReturnRequest {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  orderId: Types.ObjectId;
  @Prop({ type: MongooseSchema.Types.ObjectId, sparse: true, unique: true })
  activeOrderId?: Types.ObjectId;
  @Prop({ required: true }) orderCode: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  userId: Types.ObjectId;
  @Prop({ enum: ['refund', 'exchange'], required: true }) type:
    'refund' | 'exchange';
  @Prop({ type: [ReturnItemSchema], required: true }) items: ReturnItem[];
  @Prop({ required: true, trim: true }) reason: string;
  @Prop({ trim: true, maxlength: 1000 }) description?: string;
  @Prop({ type: [String], default: [] }) images: string[];
  @Prop() video?: string;
  @Prop({ type: RefundBankAccountSchema }) refundAccount?: RefundBankAccount;
  @Prop({ min: 0 }) refundAmount?: number;
  @Prop({ enum: RETURN_STATUSES, default: 'pending', index: true })
  status: ReturnStatus;
  @Prop({ trim: true }) adminNote?: string;
  @Prop({ trim: true }) rejectReason?: string;
  /** Mã vận đơn khách gửi hàng về (nhập tay). */
  @Prop({ trim: true }) returnTrackingCode?: string;
  @Prop({ type: [ReturnHistoryEntrySchema], default: [] })
  history: ReturnHistoryEntry[];

  createdAt?: Date;
  updatedAt?: Date;
}

export const ReturnRequestSchema = SchemaFactory.createForClass(ReturnRequest);
