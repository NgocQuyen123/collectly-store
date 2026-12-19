import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SupplierDocument = HydratedDocument<Supplier>;

/** Nhà cung cấp hàng. Không xoá (phiếu nhập cũ còn tham chiếu), chỉ ngừng giao dịch. */
@Schema({ timestamps: true, collection: 'suppliers', versionKey: false })
export class Supplier {
  @Prop({ required: true, trim: true }) name: string;
  @Prop({ trim: true }) phone?: string;
  @Prop({ trim: true, lowercase: true }) email?: string;
  @Prop({ trim: true }) address?: string;
  @Prop({ trim: true }) taxCode?: string;
  @Prop({ trim: true }) note?: string;
  @Prop({ default: true, index: true }) isActive: boolean;
}

export const SupplierSchema = SchemaFactory.createForClass(Supplier);
SupplierSchema.index({ name: 1 });
