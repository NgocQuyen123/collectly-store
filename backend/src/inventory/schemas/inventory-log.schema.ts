import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type InventoryLogDocument = HydratedDocument<InventoryLog>;

export const INVENTORY_LOG_TYPES = [
  'import',
  'adjust',
  'order',
  'order_cancel',
  'return',
] as const;
export type InventoryLogType = (typeof INVENTORY_LOG_TYPES)[number];

/** Lịch sử thay đổi tồn kho: ai, khi nào, thay đổi bao nhiêu, lý do (UC26). */
@Schema({
  timestamps: { createdAt: true, updatedAt: false },
  collection: 'inventory_logs',
  versionKey: false,
})
export class InventoryLog {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true, index: true })
  productId: Types.ObjectId;
  @Prop({ required: true }) productName: string;
  @Prop({ required: true, index: true }) sku: string;
  @Prop({ required: true }) change: number;
  @Prop() stockAfter?: number;
  @Prop({ required: true, enum: INVENTORY_LOG_TYPES }) type: InventoryLogType;
  @Prop({ trim: true }) note?: string;
  @Prop() orderCode?: string;
  /** Mã chứng từ khác (phiếu nhập PN…). */
  @Prop({ index: true, sparse: true }) reference?: string;
  @Prop({ type: MongooseSchema.Types.ObjectId }) actorId?: Types.ObjectId;
  @Prop() actorName?: string;
  createdAt?: Date;
}

export const InventoryLogSchema = SchemaFactory.createForClass(InventoryLog);
InventoryLogSchema.index({ createdAt: -1 });
