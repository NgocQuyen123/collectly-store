import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type RefundDocument = HydratedDocument<Refund>;

export const REFUND_SOURCES = [
  'cancel',
  'admin_cancel',
  'return',
  'overpaid',
  'late_payment',
  /** Admin tạo tay: bồi thường, hoàn một phần… */
  'manual',
  /** Sửa đơn đã thanh toán làm tổng tiền giảm → hoàn phần chênh lệch. */
  'adjustment',
] as const;
export type RefundSource = (typeof REFUND_SOURCES)[number];

@Schema({ _id: false })
export class RefundBankAccount {
  @Prop({ trim: true }) bankName?: string;
  @Prop({ trim: true }) accountNumber?: string;
  @Prop({ trim: true }) accountName?: string;
}

export const RefundBankAccountSchema =
  SchemaFactory.createForClass(RefundBankAccount);

/** Yêu cầu hoàn tiền (UC16, UC30, UC31, UC33): kế toán chuyển khoản thủ công rồi xác nhận. */
@Schema({ timestamps: true, collection: 'refunds', versionKey: false })
export class Refund {
  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  orderId?: Types.ObjectId;
  @Prop({ index: true }) orderCode?: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  userId?: Types.ObjectId;
  @Prop({ required: true, min: 1 }) amount: number;
  @Prop({ required: true, trim: true }) reason: string;
  @Prop({ enum: REFUND_SOURCES, required: true }) source: RefundSource;
  @Prop({ type: RefundBankAccountSchema }) bankAccount?: RefundBankAccount;
  /** Giao dịch SePay gốc (tiền thừa / trả muộn) — chống tạo trùng. */
  @Prop({ unique: true, sparse: true }) transactionId?: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, unique: true, sparse: true })
  returnRequestId?: Types.ObjectId;
  @Prop({ enum: ['pending', 'completed'], default: 'pending', index: true })
  status: 'pending' | 'completed';
  @Prop({ trim: true }) transactionRef?: string;
  @Prop({ trim: true }) note?: string;
  /** Người tạo yêu cầu (với yêu cầu admin tạo tay). */
  @Prop() createdBy?: string;
  @Prop() processedBy?: string;
  @Prop() processedAt?: Date;

  createdAt?: Date;
  updatedAt?: Date;
}

export const RefundSchema = SchemaFactory.createForClass(Refund);
