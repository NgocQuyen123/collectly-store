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
}

export const StoreProfileSchema = SchemaFactory.createForClass(StoreProfile);
