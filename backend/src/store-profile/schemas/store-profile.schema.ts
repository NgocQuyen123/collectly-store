import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type StoreProfileDocument = HydratedDocument<StoreProfile>;

/** Thông tin người bán in trên hóa đơn; chỉ có một document (`key: 'default'`). */
@Schema({ timestamps: true, collection: 'store_profiles', versionKey: false })
export class StoreProfile {
  @Prop({ required: true, unique: true, default: 'default' }) key: string;
  @Prop({ trim: true }) name?: string;
  @Prop({ trim: true }) taxCode?: string;
  @Prop({ trim: true }) address?: string;
  @Prop({ trim: true }) phone?: string;
  @Prop({ trim: true }) email?: string;
  @Prop({ trim: true }) bankAccount?: string;
  /** Thuế suất GTGT (%) in trên hóa đơn: 0, 5, 8, 10; null = không ghi VAT (hộ kinh doanh không kê khai). */
  @Prop({ type: Number, default: null }) vatRate?: number | null;
}

export const StoreProfileSchema = SchemaFactory.createForClass(StoreProfile);
