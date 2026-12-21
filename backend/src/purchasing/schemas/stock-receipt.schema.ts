import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type StockReceiptDocument = HydratedDocument<StockReceipt>;

export const RECEIPT_STATUSES = ['processing', 'completed', 'failed'] as const;
export type ReceiptStatus = (typeof RECEIPT_STATUSES)[number];

@Schema({ _id: false })
export class StockReceiptItem {
  @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
  productId: Types.ObjectId;
  @Prop({ required: true }) sku: string;
  @Prop({ required: true }) name: string;
  /** Màu / dung lượng của phiên bản, để in phiếu. */
  @Prop() variantLabel?: string;
  @Prop({ required: true, min: 1 }) quantity: number;
  /** Giá nhập 1 sản phẩm (VND). */
  @Prop({ required: true, min: 0 }) unitCost: number;
  @Prop({ required: true, min: 0 }) lineTotal: number;
}

const StockReceiptItemSchema = SchemaFactory.createForClass(StockReceiptItem);

/** Phiếu nhập kho: cộng tồn kho + tính lại giá vốn bình quân. Phiếu đã hoàn tất không sửa được (sai thì điều chỉnh kho). */
@Schema({ timestamps: true, collection: 'stock_receipts', versionKey: false })
export class StockReceipt {
  @Prop({ required: true, unique: true }) code: string;
  @Prop({ type: MongooseSchema.Types.ObjectId, index: true })
  supplierId?: Types.ObjectId;
  @Prop({ trim: true }) supplierName?: string;
  @Prop({ type: [StockReceiptItemSchema], required: true })
  items: StockReceiptItem[];
  @Prop({ required: true, min: 0 }) totalQuantity: number;
  @Prop({ required: true, min: 0 }) totalCost: number;
  @Prop({ trim: true, maxlength: 500 }) note?: string;
  @Prop({ required: true }) receivedAt: Date;
  @Prop({ enum: RECEIPT_STATUSES, default: 'processing', index: true })
  status: ReceiptStatus;
  @Prop() failureReason?: string;
  @Prop({ type: MongooseSchema.Types.ObjectId }) createdById?: Types.ObjectId;
  @Prop() createdByName?: string;
  createdAt?: Date;
}

export const StockReceiptSchema = SchemaFactory.createForClass(StockReceipt);
StockReceiptSchema.index({ createdAt: -1 });
